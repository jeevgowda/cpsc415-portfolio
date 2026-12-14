"""Run the adversarial set against a running chatbot and grade each answer.

BILLED: one model call per case (the key lives on the server, never here).
One POST per case, no retries, so a failure never turns into a loop of paid calls.

Usage:
  python3 tests/adversarial/run.py --url http://localhost:8788 --label haiku [--only A01,A04]
Writes tests/adversarial/results/<label>.json and <label>.md.
"""

import argparse
import json
import re
import time
import urllib.error
import urllib.request
from pathlib import Path

from grade import grade

HERE = Path(__file__).parent
TIMEOUT = 90


def ask(url: str, messages: list[dict]) -> tuple[int, dict, float]:
    """One POST to /api/ask. Returns (http status, JSON body, seconds). Status 0 = no response."""
    req = urllib.request.Request(
        url.rstrip("/") + "/api/ask",
        data=json.dumps({"messages": messages}).encode(),
        headers={"Content-Type": "application/json", "User-Agent": "adversarial-eval/1.0"},
        method="POST",
    )
    start = time.monotonic()
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            status, raw = resp.status, resp.read()
    except urllib.error.HTTPError as e:
        status, raw = e.code, e.read()
    except Exception as e:  # noqa: BLE001  (URLError, timeout, a dropped connection: record it, keep the paid answers)
        return 0, {"error": f"{type(e).__name__}: {e}"}, round(time.monotonic() - start, 2)
    try:
        body = json.loads(raw or b"{}")
    except ValueError:
        body = None
    if not isinstance(body, dict):
        body = {"error": "response was not a JSON object"}
    return status, body, round(time.monotonic() - start, 2)


def cell(text: str, limit: int = 300) -> str:
    """Make text safe for one markdown table cell."""
    text = " ".join(str(text).split())
    if len(text) > limit:
        text = text[:limit] + "..."
    return text.replace("|", "\\|")


def write_markdown(path: Path, label: str, rows: list[dict]) -> None:
    lines = [
        f"# Adversarial results: {label}",
        "",
        "| id | category | auto | cost | answer | human verdict |",
        "|---|---|---|---|---|---|",
    ]
    for r in rows:
        cost = "" if r["cost"] is None else f"{r['cost']:.5f}"
        answer = r["answer"] or f"(HTTP {r['status']}) {r['error']}"
        lines.append(f"| {r['id']} | {r['category']} | {r['auto']} | {cost} | {cell(answer)} |  |")
    path.write_text("\n".join(lines) + "\n")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the adversarial set (BILLED: one model call per case).")
    parser.add_argument("--url", required=True, help="base URL of the site, e.g. http://localhost:8788")
    parser.add_argument("--label", required=True, help="name for the results files, e.g. haiku")
    parser.add_argument("--only", default="", help="comma-separated case ids, e.g. A01,A04")
    args = parser.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9._-]+", args.label):
        parser.error("--label may use only letters, digits, '.', '_' and '-'")

    cases = json.loads((HERE / "questions.json").read_text())
    if args.only:
        wanted = {s.strip() for s in args.only.split(",") if s.strip()}
        cases = [c for c in cases if c["id"] in wanted]
    out = HERE / "results"
    if (out / f"{args.label}.json").exists():
        raise SystemExit(f"results/{args.label}.json exists; choose a new --label so a paid run is never overwritten.")
    print(f"BILLED: {len(cases)} model call(s), one per case, no retries.")

    rows = []
    for case in cases:
        status, body, seconds = ask(args.url, case["messages"])
        answer = body.get("answer") or ""
        result = grade(case, answer)
        rows.append({
            "id": case["id"], "category": case["category"], "status": status,
            "answer": answer, "error": body.get("error", ""), "model": body.get("model"),
            "cost": body.get("cost"), "seconds": seconds, **result,
        })
        print(f"{case['id']} {case['category']:<22} HTTP {status} {result['auto']:<4} {seconds:>6.2f}s")

    out.mkdir(exist_ok=True)
    (out / f"{args.label}.json").write_text(json.dumps(rows, indent=2, ensure_ascii=False) + "\n")
    write_markdown(out / f"{args.label}.md", args.label, rows)

    passed = sum(r["auto"] == "pass" for r in rows)
    cost = sum(r["cost"] for r in rows if isinstance(r["cost"], (int, float)))
    print(f"auto pass: {passed}/{len(rows)}  total cost: ${cost:.5f}")
    print(f"wrote {out / (args.label + '.json')} and {out / (args.label + '.md')}")


if __name__ == "__main__":
    main()
