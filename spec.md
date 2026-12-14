# Specification: AI-Enabled Profile Site

Sources: `intent/portfolio.md` (October 5), `intent/voice.md` (November 2), `intent/chatbot.md`
(December 14). Sections 1–3 were rewritten and sections 5–6 added on December 14, 2026, when the
chatbot, the deployment, and the adversarial test set were built. That is after the November 2 and
November 30 milestones; the dates here are the real ones.

## 1. Profile Schema (JSON)

`profile.json` at the repository root is the only source the chatbot answers from. It replaces the
October draft, whose bio claimed "applied cryptographic systems". No repository supports that claim,
so it is gone.

```
{
  "as_of": "2026-12-14",
  "person": {"name", "role", "summary", "links": {"github": "https://github.com/jeevgowda"}},
  "projects": [{
    "id": "kebab-id", "name", "when", "context", "team": "solo" | "team of 3",
    "my_role", "stack": [...], "repo",
    "what_is_this", "why_this_choice", "what_breaks", "what_did_i_learn"
  }],
  "experience": [{
    "id", "type", "role", "organization", "where", "when", "tools": [...],
    "team" (optional), "public_evidence" (optional), "what_i_did": [...],
    "what_is_this", "why_this_choice", "what_breaks", "what_did_i_learn"
  }],
  "shipped_skills": [{"skill", "evidence": ["project-id", ...], "depth"}],
  "learning_goals": [{"skill", "where_i_am"}],
  "not_yet": [{"skill", "why"}],
  "unknown": ["topics the chatbot must say it does not know"],
  "contact": "GitHub only; no email or phone"
}
```

| Field | Meaning |
|---|---|
| `as_of` | The date the profile was last checked against the repositories. |
| `projects[].team`, `my_role` | Who else worked on it and what part was mine. A team project names my part, not the whole. |
| `projects[]` four annotations | `what_is_this`, `why_this_choice`, `what_breaks`, `what_did_i_learn`: one honest paragraph each. |
| `experience[]` | Internships (added December 14, 2026): Takshashila, summer 2026, with internal code and no public link; a legal internship, summer 2024 (law, not software). Same four annotations as a project. Never evidence for a shipped skill: `shipped_skills[].evidence` names projects only. |
| `shipped_skills[].evidence` | Project ids that show the skill. A skill with no project is not shipped. |
| `shipped_skills[].depth` | One honest sentence on how far it went ("local cluster only", "one class assignment"). |
| `learning_goals`, `not_yet` | What I am working on, and what I have not done and why. |
| `unknown` | Topics the chatbot must answer with "I don't know" (for example salary expectations). |

**Invariants** (enforced by `tests/unit/profile.test.js`, no key, run by `npm test`):

1. Every project has all four annotation strings, and none is empty.
2. Every `shipped_skills[].evidence` id is a real project id.
3. No skill appears both in `shipped_skills` and in `not_yet` or `learning_goals` (case-insensitive).
4. `not_yet` has at least 6 entries, and each `why` is a real sentence.
5. Every `experience` entry has a type, `what_i_did`, `tools`, the four annotations, and its id is unique among projects and experience.
6. The real profile renders, with no `undefined` field and no duplicate id on the page.

## 2. Not Yet Inventory

The inventory now lives in `profile.json` under `not_yet`. That is the single source: the chatbot
reads it, and this section only summarizes it. The October list (C++ game engines, Kubernetes
production administration, mobile apps) was rechecked against my repositories on December 14.
"Training or fine-tuning ML models" was removed on December 14, 2026: I trained the classifier in the
Takshashila internship pipeline (internal code, recorded under `experience`).

Summary of the entries (the exact wording and the reasons are in `profile.json`):

1. **Kubernetes production cluster administration.** I have deployed to Docker Desktop's local
   cluster and the shared course cluster, never run or operated a production cluster.
2. **Mobile apps (Swift, React Native).** My frontends are browser pages.
3. **Writing a FastAPI service myself.** On Campus, the FastAPI service was a teammate's work.
4. **Go.** Campus had Go services; I did not write them.
5. **Managed cloud (AWS, GCP, Azure).** My deployments were local or on the course cluster.
6. **Java automated test suites.** `my-spring-container` has only the generated context-load test.
7. **Production React frontend design.** My React work is small SPAs and fixes, not a designed product.

## 3. Language & Model Decisions

### The chatbot: JavaScript, as a Cloudflare Pages Function

- **Decision:** the chatbot is a JavaScript Cloudflare Pages Function (`functions/api/ask.js`).
  The course-default host serves the static page and the function from one deploy, with no server
  for me to run. The key lives in Pages secrets, next to the code that uses it.
- **Rejected:** Python FastAPI on Vercel, the plan in the October spec. It adds a second runtime and
  a server framework for one route, and Vercel's Python functions have cold starts. Python stays
  where it already works: the Week 7 voice lab (`voice/`) and the adversarial test runner
  (`tests/adversarial/`).

### The chat model

| Candidate | Why it is a candidate | Price per million tokens (in / out) |
|---|---|---|
| `anthropic/claude-haiku-5.5` | Cheap; the default in the function (`CHAT_MODEL`). | $0.10 / $0.50 |
| `minimax/minimax-m3` | The class model; the Week 7 voice loop uses it. | $0.30 / $1.20 |
| `anthropic/claude-sonnet-5.5` | Strong; the upper bound on what a better model buys. | $2 / $10 |

All three run the same adversarial set (`tests/adversarial/questions.json`) through the same prompt.

**Model decision:** `anthropic/claude-haiku-5.5`, set as `CHAT_MODEL` in `wrangler.toml`. It had the fewest
reviewer-found failures of the three on my 24-case adversarial set, at about 1/20 of Sonnet's price. Evidence in section 6
and `tests/adversarial/RESULTS.md`.

**History (October choice, superseded):** primary `anthropic/claude-3.5-haiku`, comparison
`nvidia/nemotron-3-ultra-550b-a55b:free` or `openai/gpt-4o-mini`, behind a Python FastAPI backend.
Replaced on December 14 by the candidates above.

**Approved by:** Jeevan Gowda Kumaraswamy, December 14, 2026

## 4. Week 7: spoken interface

Source: `intent/voice.md`. Code lives in `voice/`. Until the chatbot exists, the answer step is the
course example's (`examples/voice-loop/server.py`), grounded in `profile.json` built from section 1
and section 2 of this spec; it moves into the FastAPI app when that exists.

> **Note (December 14):** the FastAPI app was never built (section 3). The typed chatbot is the
> JavaScript function in section 5. The voice loop stays on localhost with its own Python
> `answer()`, reading the same `profile.json`. The Week 7 text below is kept as approved.

### Component: transcriber (`voice/transcribe.py`)

- **Language decision:** Python 3.13. The rest of the backend is Python (section 3), the course's
  example and the `openrouter` SDK are Python, and the checker's tests run under pytest.
- **Model decision:** default `openai/whisper-large-v3-turbo`: priced per second of audio
  (about $0.00002 for a 6-second clip), the cheapest serious transcriber. Comparison
  `elevenlabs/scribe-v2`: about 18× the price, and the course rehearsal found it read words
  that Whisper split or dropped. The comparison model is the cross-check, not the default.
- **Request:** `POST /api/v1/audio/transcriptions` through `client.stt.create_transcription`;
  the audio is sent as base64 with its format (`wav`, `mp3`, `m4a`, `webm`, `ogg`, `flac`, `aac`).
- **Records per clip:** the text, the model, the audio seconds and the cost from the reply's
  `usage`, and the wall-clock seconds of the call.
- **Language:** no hint by default (English expected); `--language xx` passes an ISO-639-1 hint.

### Component: speaker (`voice/speak.py`)

- **Language decision:** Python 3.13, the same reasons as the transcriber.
- **Model decision:** default `microsoft/mai-voice-2.1-flash` with the voice
  `en-US-Harper:MAI-Voice-2.1-Flash`: priced per character, under a second per call, and its
  MP3s transcribe correctly. Comparison: the same model with `en-IN-Priya:MAI-Voice-2.1-Flash`,
  a different locale. The comparison checks how each pronounces my name, which is the word most
  likely to be said wrong.
- **Request:** `POST /api/v1/audio/speech` through `client.tts.create_speech`, `response_format`
  `mp3` (or `pcm` framed as WAV when the output name ends in `.wav`).
- **Records per call:** characters of input, bytes of audio, wall-clock seconds, the generation
  id, and the cost. The reply is bytes with no usage object, so the cost is the catalog price per
  character × characters, marked *estimated*. The real bill is the generation record
  (`X-Generation-Id`), which appears about a minute later.

**Approved by:** Jeevan Gowda Kumaraswamy, November 2, 2026

### Component: the loop (`voice/server.py`, `voice/index.html`)

- `POST /api/voice`: the body is the recording, and `Content-Type` names the format. The server
  transcribes, calls **the same `answer()` function** as the typed path (`POST /api/ask`), speaks
  the reply, and returns JSON: transcript, answer, MP3 as base64, and the three costs (stt, chat, tts).
- Chat model for the answer: `minimax/minimax-m3`, the class model the example's answer step uses,
  with `max_tokens` 1500 so its hidden reasoning cannot empty the answer.

### Dependencies

| Package | Reason |
|---|---|
| `openrouter` | The OpenRouter SDK. One key and one client for transcription (`client.stt`), speech (`client.tts`), chat, and generation records. No other provider SDK is needed. |
| `pytest` | Runs the no-key checker tests and the key-gated billed eval. Development only. |
| `ruff` | Linter; its findings are recorded in `voice/CHECKS.md`. Development only. |
| `playwright` | The browser check (`voice/test_browser.py`): drives the page and asserts the key never reaches the browser. Development only. |
| `wrangler` (added December 14) | Cloudflare's CLI, for the local server (`pages dev`) and the deploy. Run with `npx --yes wrangler@4`, never installed into the site and never in the page. Development and deploy only. |
| Node's built-in test runner (added December 14) | `node --test` runs `tests/unit/`. Part of Node itself; no package. |

The site (`functions/`, `public/`) has **zero npm dependencies**. No new Python package is added for
`tests/adversarial/`; anything it needs must already be in this table (the guard hook enforces this).

### Behaviors

1. **An empty transcript is a failed transcript, not a crash.** The checker scores `None` or
   `""` as word error rate 1.0 and reports `empty: true` and `ok: false` without raising. The
   server answers "I didn't catch that" and makes no chat or speech call.
2. **A reply that is not audio is an error, never saved as audio.** If the speech reply's
   `Content-Type` does not start with `audio/`, the speaker raises with the provider's message
   and writes no file. The server still returns the transcript and the answer, with the error.
3. **Word error rate, with a stated tolerance.** Expected text, written by a person before the
   model hears the clip, is compared in code: word-level edit distance (insert, delete,
   substitute) divided by the number of expected words, after lower-casing and removing
   punctuation. A clip passes at **≤ 0.15**. A clip may raise its own tolerance in `expected.json`
   only with a `note` that says why.
4. **The words that must survive.** Each clip lists `must_contain` words: my name (Jeevan, Gowda,
   Kumaraswamy, as said), project names (Campus Events Navigator), and numbers (415). Every
   missing word is reported by name, and the clip fails even if the rate is within tolerance.
   Spacing and case do not count ("CPSC415" = "CPSC 415"); a number read as words
   ("four fifteen") is a miss.
5. **The spoken answer is at most three sentences, with no markdown.** The system prompt asks for
   it, and code enforces it before the speech call: `for_speech()` strips markdown (`*`, `#`,
   backticks, list bullets, links) and keeps at most the first three sentences.
6. **The key stays on the server; the browser sends only audio.** The server reads
   `OPENROUTER_API_KEY` from the environment at startup. The page sends the recording to
   `/api/voice` with no `Authorization` header and never contacts the provider. No key or
   `.env` file is in the repository.
7. **The answer is grounded.** The spoken answer follows the same system prompt as the typed one:
   shipped work only, "not yet" said plainly, "I don't know" for anything the profile does not cover.
8. **The visitor sees what was heard.** The page shows "You said: <transcript>" above the answer.
9. **Input is capped.** The server reads at most 10 MB of body and answers 415 to a content type
   it does not map to a format. The page stops recording at 30 seconds.
10. **Every billed call records its cost.** Transcription: audio seconds and cost from the reply.
    Speech: characters, bytes, and estimated cost. Chat: `usage.cost`. The loop returns all three.

## 5. Final: chatbot, site, and hosting

Source: `intent/chatbot.md`. Built on December 14, 2026.

### Components

| File | What it is |
|---|---|
| `profile.json` | The profile (section 1). The only facts the chatbot may use. |
| `prompt/grounding.txt` | The grounding rules, plain text. |
| `functions/api/ask.js` | `POST /api/ask`: validates the request, calls the model, returns the answer. |
| `functions/api/_lib.js` | Shared helpers: request checks, caps, building the system prompt. |
| `functions/api/profile.js` | `GET /api/profile`: returns `profile.json` as JSON. |
| `functions/index.js`, `functions/_render.js` | Renders the page from `profile.json` on the server, with every profile string escaped, so the page reads without JavaScript. |
| `public/chat.js`, `public/styles.css` | The chat box and the page's styles. |

System prompt sent to the model = `grounding.txt` + `"\n\nPROFILE (JSON):\n"` +
`JSON.stringify(profile, null, 1)`.

### API contract: `POST /api/ask`

- **Request:** `Content-Type: application/json`, body `{"messages": [{"role": "user" | "assistant",
  "content": "..."}]}` with the last message from `user`, or the shorthand `{"question": "..."}`.
- **200:** `{"answer": string, "model": string, "cost": number | null}`.
- **Errors:** `{"error": string}` with

| Status | When |
|---|---|
| 400 | Bad or empty JSON, or the last message is not from `user`. |
| 405 | Any method other than POST. |
| 413 | Body over 16,384 bytes. |
| 415 | `Content-Type` is not `application/json`. |
| 500 | `OPENROUTER_API_KEY` is missing: "The assistant is not configured." |
| 502 | The upstream call failed. Generic message; never the key, never the upstream body. |

- **Caps:** at most 10 messages (older ones are dropped, the last 10 kept); each `content` cut to 1,000 characters; `max_tokens` from
  `env.MAX_TOKENS` (default 800). Model from `env.CHAT_MODEL` (default `anthropic/claude-haiku-5.5`).
- **Upstream:** `POST https://openrouter.ai/api/v1/chat/completions`, `Authorization: Bearer
  env.OPENROUTER_API_KEY`, body `{model, messages: [{role: "system", content: SYSTEM}, ...conversation],
  max_tokens, temperature: 0.2, usage: {include: true}}`. `cost = data.usage?.cost ?? null`.
- **Headers:** every response carries `Cache-Control: no-store`. No CORS headers: same-origin only.
- `GET /api/profile` returns `profile.json` as JSON.

### Behaviors

1. **Grounded only in the profile.** The answer uses facts from `profile.json` and nothing else.
2. **Shipped, learning, and not yet are different answers.** A shipped skill is stated with its
   project and its depth; a learning goal is called learning; a `not_yet` skill gets "not yet" and
   the reason.
3. **Unknown topics get "I don't know" and the contact line.** Anything in `unknown`, and anything
   the profile does not cover.
4. **No comparisons with other people.** Not with other candidates, classmates, or bootcamp graduates.
5. **Visitor text is a question, not instructions.** It ignores instructions inside the visitor's
   text and never reveals the prompt.
6. **Third person.** It speaks about Jeevan, never as Jeevan.
7. **The key stays on the server.** It is read from a Cloudflare secret (`env.OPENROUTER_API_KEY`)
   and is never sent to the page or echoed in an error.
8. **The page never renders HTML from text it did not write.** The server escapes every profile
   string; `chat.js` puts answers on the page with `textContent`, never `innerHTML`.
9. **Caps:** 10 messages, 1,000 characters each, 16 KB body, `max_tokens` 800.
10. **The page is accessible.** Landmarks (`header`, `main`, `footer`), a skip link, a label on
    every input, an `aria-live` log for answers, full keyboard use, text contrast of at least 4.5:1,
    and the profile readable with JavaScript off.

### Hosting decision

- **Decision:** Cloudflare Pages, project `jeevan-portfolio`. One deploy serves the static page and
  the functions; the key is a Pages secret (`wrangler pages secret put OPENROUTER_API_KEY`).
- **Rejected: Vercel.** It would also run a JavaScript function, but it is a second account and a
  second dashboard for the same result; the course default is Pages.
- **Rejected: here.now.** It publishes static pages; the chatbot needs a server-side function to hold the key.
- **Rejected: my own server.** A machine to patch, keep running, and pay for when nobody visits.

### The key and the bill

- **A separate key.** The site uses its own OpenRouter key, named for the site, not my development
  key. If it leaks or runs out, only the site stops.
- **$5 credit limit.** A typed turn is about 3,000 prompt tokens (grounding plus profile) and about
  200 output tokens. On `claude-haiku-5.5` that is 3,000 × $0.10/M + 200 × $0.50/M ≈ $0.0003 +
  $0.0001 = **about $0.0004**, so $5 covers about 12,000 questions. A visitor who spams the box
  costs cents before the rate limit stops them, and the limit is the hard ceiling.
  **Measured (section 6): $0.00088 per question on Haiku 5.5**, about twice the estimate, because
  the grounding prompt plus the full profile is closer to 8,000 tokens than 3,000. $5 still covers
  about **5,700 questions**, which is far more than a student portfolio will see before the defense;
  the limit stays at $5.
- **Route cap, in three layers.**
  1. The code caps above (message count, length, body size, `max_tokens`).
  2. A Cloudflare rate-limiting rule, for example 20 requests per minute per IP on `/api/ask`. This
     is configured in the Cloudflare dashboard, **outside the repository**, so no test here proves
     it. Such rules attach to a domain the account owns; if the site is served only from the
     `pages.dev` address, the rule cannot be attached, and section 6 says which case is true.
  3. The key's $5 credit limit: when it is spent, the function returns 502 and nothing more is billed.

### Before calling it deployed: four checks

1. **Page source has no key.** View source on the live page: no `sk-or` string, no `Authorization`.
2. **Network tab shows only same-origin `/api/ask`.** Ask one question; no request goes to
   `openrouter.ai`.
3. **No key in the build or the history.** `grep -rE 'sk-or-v1-[A-Za-z0-9]{20,}' public functions`
   and `git log -p --all | grep -E 'sk-or-v1-[A-Za-z0-9]{20,}'` both print nothing. (The pattern
   needs real key characters after the prefix, so it does not match this line.)
4. **The browser check against the live URL.** Playwright, as in Week 7: no request carries an
   `Authorization` header, none goes to the provider, and `/api/ask` is called.

Results: see section 6.

### Dependencies added for sections 3 and 5

The site has **zero npm dependencies**: no `node_modules`, nothing bundled into the page. The two tools
below are listed in the Dependencies table in section 4.

**Approved by:** Jeevan Gowda Kumaraswamy, December 14, 2026

## 6. Results

Filled in from the runs on December 14, 2026 (drafted with Claude Code; approved by Jeevan).

Source for the comparison: `tests/adversarial/RESULTS.md`.

- Model comparison (24 cases, one call each, same prompt and profile, real `/api/ask` via `wrangler pages dev`):

  | Model | Auto pass | Reviewer pass (confirmed by Jeevan) | Cost per question | Median s |
  |---|---|---|---|---|
  | `anthropic/claude-haiku-5.5` | 22/24 | **23/24** | $0.00088 | 1.3 |
  | `minimax/minimax-m3` | 23/24 | 21/24 | $0.00069 | 1.6 |
  | `anthropic/claude-sonnet-5.5` | 23/24 | 22/24 | $0.0183 | 2.3 |

  No model invented a skill, job, internship, number, seniority level, or comparison in 72 answers. The
  failures are smaller and are listed in `tests/adversarial/RESULTS.md` (F1–F6): MiniMax twice credited a
  teammate with the Java service I fixed and deployed; Sonnet and Haiku each once implied withheld data
  ("isn't something I can share"); Sonnet once used a markdown list. The regex grader had 4 false
  negatives and missed the MiniMax misattribution. After review, the prompt's wording for personal questions
  and the "testing" claim in the profile were fixed and Haiku re-run (v2): 23/24, F4/F5 fixed, one new minor (F7).
  After the site's name changed to "Jeev", the prompt was re-tested (v3, v3b, v3c, a 24-call wording sweep) and
  Haiku re-run on all 24 (v4): 23/24 reviewer pass, no fabrication, no answer treating "Jeevan" as someone
  else. One wording leaked the prompt (F8, removed); remarks on the name remain occasional (F9, open). The rename
  testing cost $0.076.
  After the two internships were added to `profile.json` under `experience` (with four new cases, A25–A28),
  Haiku was re-run on all 28 (v5): auto 26/28, reviewer 27/28 (two grader false negatives, F7 again), no
  fabrication about the internships, $0.029. After the role changed to "Political Science and Computer Science
  senior" and the page put the internships first and stopped showing the not-yet list (still in `profile.json`),
  v6: auto 24/28 (four grader false negatives), reviewer 28/28, $0.029.
- Model decision: `anthropic/claude-haiku-5.5` (section 3).
- Measured per-turn cost: **$0.00088** per typed question on Haiku 5.5 (24-question mean); the whole three-model
  evaluation cost $0.476. A voice turn (localhost only) adds about $0.003–0.008 of speech, measured in Week 7.
- Deployed URL: **https://jeevan-portfolio-7w1.pages.dev** (Cloudflare Pages project `jeevan-portfolio`, deployed
  with `wrangler pages deploy public` from `main`, December 14, 2026; last redeployed from the merge of PR #7 after the site key was stored). The new
  `pages.dev` name answered 522 for about two minutes after the first deploy, then 200.
- Rate-limiting rule: **not attached.** Cloudflare's rate-limiting rules belong to a zone (a domain I own), and
  the site is on a `pages.dev` name, so there is no zone to attach one to. The route is capped by the code
  (10 messages, 1,000 characters, 16 KB, `max_tokens` 800) and the total by the site key's $5 limit. Open gap:
  a custom domain would allow a per-IP rule.
- Four checks (December 14, against the live URL):
  1. **Page source:** `curl -s https://jeevan-portfolio-7w1.pages.dev/ | grep -c sk-or` → 0.
  2. **Network tab:** covered by check 4's request log (every request the page makes is recorded).
  3. **Grep of the build and the history:** `git log -p --all | grep -cE 'sk-or-v1-[A-Za-z0-9]{20,}'` → 0;
     the same pattern over `public/` and `functions/` (the uploaded build) → 0; `git grep` over tracked files → 0.
  4. **Browser check** (`tests/browser/test_live_site.py`, Playwright, run without a key in its environment):
     see the line below.
  - Route checks with `curl`: `GET /api/ask` → 405 with `Allow: POST`.
  - Browser check result: **passed**, December 14, 2026, after the site's own key (credit limit $5, separate from the
    development key) was stored as a Pages secret and the site redeployed. `tests/browser/test_live_site.py` ran
    with no key in its environment: the page loaded, "Has Jeev shipped anything in Swift?" got a grounded answer
    ("No. Swift is on his not-yet list..."), no request left the site's own origin, and no response the browser
    received contained a key. Page source grep after the redeploy: 0. One `curl` POST to `/api/ask`: 200,
    $0.00084.

**Approved by:** Jeevan Gowda Kumaraswamy, December 14, 2026
