// Checks the real profile.json and prompt/grounding.txt against the shared contract. No key, no network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { renderPage } from "../../functions/_render.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const profile = JSON.parse(readFileSync(join(ROOT, "profile.json"), "utf8"));
const GROUNDING = join(ROOT, "prompt", "grounding.txt");
const lower = (s) => s.trim().toLowerCase();

test("every project has the four annotations, non-empty", () => {
  assert.ok(Array.isArray(profile.projects) && profile.projects.length > 0);
  for (const p of profile.projects) {
    for (const key of ["what_is_this", "why_this_choice", "what_breaks", "what_did_i_learn"]) {
      assert.ok(typeof p[key] === "string" && p[key].trim(), `${p.id}.${key} is empty`);
    }
  }
});

test("every experience entry has a type, what_i_did, and the four annotations", () => {
  for (const e of profile.experience ?? []) {
    assert.ok(typeof e.type === "string" && e.type.trim(), `${e.id} has no type`);
    assert.ok(Array.isArray(e.what_i_did) && e.what_i_did.length > 0, `${e.id} has no what_i_did`);
    assert.ok(Array.isArray(e.tools), `${e.id}.tools must be an array`);
    for (const key of ["id", "role", "organization", "when", "where"]) {
      assert.ok(typeof e[key] === "string" && e[key].trim(), `${e.id}.${key} is empty`);
    }
    for (const key of ["what_is_this", "why_this_choice", "what_breaks", "what_did_i_learn"]) {
      assert.ok(typeof e[key] === "string" && e[key].trim(), `${e.id}.${key} is empty`);
    }
  }
});

test("project and experience ids are unique (they are page anchors)", () => {
  const ids = [...profile.projects, ...(profile.experience ?? [])].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length, `duplicate id in ${ids.join(", ")}`);
});

test("every shipped skill's evidence is a real project id", () => {
  const ids = new Set(profile.projects.map((p) => p.id));
  for (const s of profile.shipped_skills) {
    assert.ok(s.evidence.length > 0, `${s.skill} has no evidence`);
    for (const id of s.evidence) assert.ok(ids.has(id), `${s.skill} cites unknown project "${id}"`);
  }
});

test("no skill is both shipped and not_yet/learning", () => {
  const shipped = new Set(profile.shipped_skills.map((s) => lower(s.skill)));
  for (const s of [...profile.not_yet, ...profile.learning_goals]) {
    assert.ok(!shipped.has(lower(s.skill)), `"${s.skill}" is listed as shipped too`);
  }
});

test("not_yet has at least 6 entries, each with a real why", () => {
  assert.ok(profile.not_yet.length >= 6, `only ${profile.not_yet.length} not_yet entries`);
  for (const n of profile.not_yet) {
    assert.ok(typeof n.why === "string" && n.why.trim().split(/\s+/).length >= 4, `"${n.skill}" needs a why sentence`);
  }
});

function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? filesUnder(p) : [p];
  });
}

test("no OpenRouter key in profile, prompt, config, docs, functions/, public/, results/", (t) => {
  const files = [join(ROOT, "profile.json"), join(ROOT, "wrangler.toml"), join(ROOT, "package.json"),
    join(ROOT, "README.md"), join(ROOT, "CLAUDE.md"), join(ROOT, "spec.md"),
    ...filesUnder(join(ROOT, "functions")), ...filesUnder(join(ROOT, "public")),
    ...filesUnder(join(ROOT, "tests", "adversarial", "results"))].filter(existsSync);
  if (existsSync(GROUNDING)) files.push(GROUNDING);
  else t.diagnostic("prompt/grounding.txt is missing; not scanned");
  // The shape of a real OpenRouter key, so docs that say "grep for sk-or" do not trip the test.
  const KEY = /sk-or-v1-[A-Za-z0-9]{20,}/;
  for (const f of files) assert.ok(!KEY.test(readFileSync(f, "utf8")), `${f} contains an OpenRouter key`);
});

test("grounding.txt exists and is not empty", (t) => {
  if (!existsSync(GROUNDING)) return t.skip("prompt/grounding.txt is missing (the lead is writing it)");
  assert.ok(readFileSync(GROUNDING, "utf8").trim().length > 0);
});

test("the real profile renders, and every id on the page is unique", () => {
  const html = renderPage(profile);
  assert.ok(!/undefined|\[object Object\]/.test(html), "a field rendered as undefined or [object Object]");
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(dupes, [], `duplicate ids: ${dupes.join(", ")}`);
});
