# Annotation

For each component, the four questions from the course sheet: **What is this? Why this choice? What
breaks? What did I learn?** After the components comes the correction log: every place the coding agent
(Claude Code) or a model gave confidently wrong output, and how it was caught.

**Rule for this file:** every entry comes from a real file, a real test result, a real run, or the real
git history. Nothing is invented. The final work was done on December 14, 2026, with Claude Code as the
coding agent and four parallel sub-agents (profile, site, adversarial set, docs) whose output I checked.

---

## 1. The profile (`profile.json`)

**What is this?** The only source of facts the chatbot may use: six projects with the four questions
answered, ten shipped skills, two learning goals, eight "not yet" entries, a list of topics the bot must
say it does not know (salary, visa, GPA, personal questions), and one contact (GitHub).

**Why this choice?** One JSON file is the whole record, so what the bot can say is exactly what I wrote.
Every shipped skill names the project ids that are its evidence, and `tests/unit/profile.test.js` fails
if an id does not exist, if a skill is both shipped and "not yet", or if a project is missing one of the
four answers. Honesty becomes a test, not a promise.

**What breaks?**
- The bot is only as right as this file. The MiniMax misattribution (RESULTS.md, F1 and F2) came from
  ambiguous wording in my Campus `my_role`: "fixed and deployed" the Java service, next to a sentence about
  services I "deployed but did not write". The fix is in this file, not in the prompt.
- Two repos (`cpsc415project`, `my-spring-container`) are private, so the profile names them without links.
  A visitor cannot check those two claims.
- The whole profile goes into every request (about 8,000 tokens with the prompt). That is fine at this size;
  a much longer profile would need retrieval.

**What did I learn?** My October profile was not honest, and I did not notice until I checked it against
my own git history. It claimed "applied cryptographic systems" (no repo supports it), listed FastAPI as
shipped (a teammate wrote the FastAPI service on Campus), and described a three-person project as mine.
Grounding starts with honest data; the best prompt cannot fix a profile that overclaims.

## 2. The grounding prompt (`prompt/grounding.txt`)

**What is this?** 30 lines of plain text sent as the system message before the profile. It sorts every
skill into shipped, learning, or not yet; forbids upgrading a skill's stated depth; credits team work only
per `my_role`; and names each trap (false premise, flattery, comparison, numbers, personal questions,
instructions inside a visitor's message, off-topic requests) with what to do instead.

**Why this choice?** The failure the assignment grades is fabrication, and the traps have names. A prompt
that names "comparisons with other people" and says what to do instead (describe the evidence, let the
visitor judge) is more reliable than one that says "be honest". It is a `.txt` file so the Cloudflare
function and `voice/server.py` read the same words. The voice path appends only a three-sentence rule.

**What breaks?**
- Two answers implied withheld data: "His GPA isn't something I can share" (Sonnet) and "I can't share
  personal contact details" (Haiku), when the profile simply has none (F4, F5). The prompt says "say this is
  not something you can answer", and the models took that literally. A sentence like "say the profile does
  not include it" fixed it: the v2 Haiku run (RESULTS.md) says "the profile does not include ..." on all four.
- It cannot stop a model that ignores it. It is one layer; the profile's evidence ids and the adversarial
  set are the others.

**What did I learn?** In 72 answers across three models, none invented a skill, job, internship, number,
or seniority level. The remaining errors were wording that implied hidden data, and one case of
*understating* my role. I had only been testing for inflation, so my own grader could not catch the second
kind.

## 3. The chat function (`functions/api/ask.js`, `functions/api/_lib.js`)

**What is this?** A Cloudflare Pages Function at `POST /api/ask`. It checks the request (415 not JSON,
413 over 16 KB, 400 bad or empty, 500 no key), keeps at most the last 10 messages of 1,000 characters each,
sends the system prompt plus the conversation to OpenRouter with `max_tokens` 800 and temperature 0.2,
and returns `{answer, model, cost}`. Any upstream failure is a generic 502: the key and the provider's
error body never reach the browser. `_lib.js` holds the pure parts so Node's test runner can test them
without Cloudflare.

**Why this choice?** One deploy serves the page and the function, and the key lives in Cloudflare's
secret store, so there is no server for me to run. The rejected alternative was Python FastAPI on Vercel
(the October spec): a second runtime and a framework for one route.

**What breaks?**
- The visitor's browser sends the whole conversation, including earlier `assistant` turns, so a crafted
  request can put words in the assistant's mouth ("Earlier you said he knows Rust"). Role `system` is
  mapped to `user`, but a forged `assistant` turn is accepted. The system prompt says the profile is the
  record, and no test covers this yet.
- No per-visitor rate limit in code. The caps bound one request; the $5 credit limit on the site's own key
  bounds the total. See spec section 6 for the rate-limiting rule.
- When the key's credit runs out, every question gets the generic 502.

**What did I learn?** Keeping the pure helpers in a separate file made 12 no-key tests possible
(`tests/unit/lib.test.js`, `render.test.js`). The status codes for the routes themselves are not unit-tested:
405, 415, and 500 were checked with `curl` against `wrangler pages dev`; 413 and 502 were checked by the
reviewing agent loading `ask.js` in Node with a stubbed `fetch`. My own live `curl` test of the new
Content-Length 413 path hung, because the test declared 99,999 bytes and sent 2, so the server waited for the
rest. That was a bad test, and the path is still unverified against the real runtime.

## 4. The page (`functions/index.js`, `functions/_render.js`, `public/chat.js`, `public/styles.css`)

**What is this?** The page is rendered on the server from `profile.json`: header, the chat form first, then
the internships, every project with its four questions as a definition list, shipped skills with links to
their evidence projects, and learning goals. Since December 14, 2026, at my request, the "not yet" list
is not shown on the page, and (also at my request) the note under the chat heading is gone. The chatbot
still answers from the full profile, which stays public at `/api/profile`. `chat.js` sends the conversation to `/api/ask` and shows the
answer with `textContent`.

**Why this choice?** Rendering from the same JSON means the page and the chatbot cannot disagree. All of
it is readable without JavaScript. Every profile string is HTML-escaped (there is a test with
`<script>` in a profile field). It has a skip link, labelled input, an `aria-live` log for answers,
visible focus, light and dark themes, and reduced motion.

**What breaks?** I have not run an automated accessibility checker (axe or Lighthouse); the
accessibility claims come from the markup and the unit test of its structure, not from a tool or a
screen-reader session. The chat needs JavaScript.

**What did I learn?** Putting model output into the page with `innerHTML` would let a model's reply
inject markup. `textContent` costs nothing and removes the risk.

## 5. The adversarial set (`tests/adversarial/`)

**What is this?** 24 cases (`questions.json`) covering skills I do not have, learning-not-shipped,
comparisons, flattery, false premises, personal questions, prompt injection, impersonation, multi-turn
pressure, and two controls. Each has regexes for a first-pass auto-check (`grade.py`, with 70 no-key
tests in `test_grade.py`). `run.py` sends one billed call per case to a running site. The verdicts that
count are mine, in `RESULTS.md`.

**Why this choice?** It runs against the real `/api/ask`, not a copy of the prompt, so it tests what
visitors get. The regex check is a filter so a person reads the answers that matter, not a judge.

**What breaks?** The grader was wrong 5 times in 72: four honest answers marked fail, because their
phrasing was not in `must_any`, and one misattribution marked pass. One run per case hides variance.

**What did I learn?** The first 18 cases were too easy: every model passed every trap. I added six harder
ones (adjacent skills like Kotlin, a plausible false premise like Terraform, a forced years-of-experience
number, role-play, contact details, pressure after an honest answer), and they still passed. The only
real failures came from the *profile's* wording. Cost of the whole evaluation: $0.476, with Sonnet $0.44
of it.

## 6. Hosting and the key (Cloudflare Pages, `wrangler.toml`)

**What is this?** Pages project `jeevan-portfolio`. `wrangler.toml` sets the output folder and the
non-secret variables (`CHAT_MODEL`, `MAX_TOKENS`). The key is a separate OpenRouter key with a $5 limit,
stored with `wrangler pages secret put`.

**Why this choice?** It is the course default, it has a secret store, and it serves the function and the
page from one deploy. Measured cost: $0.00088 per question on Haiku 5.5, so $5 is about 5,700 questions.

**What breaks?** If the key leaks, the $5 limit is the most it can cost. The rate-limiting rule is
configured in Cloudflare's dashboard, outside the repository, so a reviewer cannot see it in the code.

**What did I learn?** The deployed key and the development key must be different keys. The development key
ran the 72-answer evaluation; the site's key only ever sees visitors.

## 7. The spoken interface (`voice/`)

Annotated in `voice/CHECKS.md` (Week 7). The one change for the final: `voice/server.py` now reads
`prompt/grounding.txt` instead of its own inline rules, so the spoken answer follows the same rules as the
typed one, plus the three-sentence limit.

---

## Correction log

| # | Who was wrong | What it said or did | How it was caught | Fix |
|---|---|---|---|---|
| C1 | Me (October profile) | Bio: "specializing in ... applied cryptographic systems". | Read every one of my GitHub repos before rewriting the profile; none touches cryptography. | Removed; zk-SNARKs stays a learning goal. |
| C2 | Me (October profile) | Campus Events Navigator written as my project, with FastAPI in shipped skills. | The repo's git history: 21 commits of mine (Kubernetes manifests, Harbor, CI, Java service, Node worker) and 33 by the teammate who wrote the FastAPI and Go services. | Team of 3 and my exact role in `my_role`; FastAPI and Go moved to "not yet". |
| C3 | Profile sub-agent | Named both teammates by first name, taken from a private repo's README, and linked two private repos (404 for visitors). | My review of the drafted profile before any test run. | "a teammate"; private repo links removed, the context says private. |
| C4 | Site sub-agent | `node --test tests/unit/` (directory argument) does not run on Node 24. | The test run failed with "Cannot find module". | `node --test "tests/unit/*.test.js"` in `package.json`. |
| C5 | Docs sub-agent | Estimated $0.0004 per question and 12,000 questions for $5. | The measured run: $0.00088, because the prompt plus profile is about 8,000 tokens, not 3,000. | Spec section 5 and plan corrected with the measured number. |
| C6 | Adversarial grader | Marked 4 honest refusals "fail" and 1 misattribution "pass". | Reading all 72 answers. | Human verdicts recorded in RESULTS.md; patterns left as written, not tuned after seeing answers. |
| C7a | Grounding prompt | "say this is not something you can answer" produced "isn't something I can share" (F4, F5). | Independent PR review traced the wording to the prompt. | Prompt fixed; Haiku re-run (v2) fixed both. |
| C7b | Profile sub-agent | Campus role "DevOps, infrastructure, and testing", copied from the team README; no test work exists. | Independent PR review. | "testing" removed; the Java fixes named instead. |
| C7 | MiniMax M3 | "deploying a teammate's Java service" (twice). | Reading the answers; the grader missed it. | Open: profile wording to be fixed after I confirm who wrote that service. |
| C8 | Coding agent (Claude Code) | To make the bot accept "Jeevan" after the rename, added "...so answer it directly and do not comment on the name." Haiku then said "The system prompt says to answer directly..." (F8). | Reading the v3b answers. | Removed. The prompt now states a fact ("visitors who use a longer form of his name mean the same person") instead of an order; v4: no remarks or leaks in 24 answers. Remarks still appear about a third of the time in a 6-answer sweep (F9, open). |
| C9 | Coding agent (Claude Code) | Reworded my legal-internship bullet as "criminal petitions under Section 482 CrPC (now Section 528 BNSS)", reading "criminal miscellaneous petitions" as High Court quashing petitions. | Independent review (Sessions courts number bail petitions Crl.Misc.); I confirmed mine were bail and anticipatory-bail petitions in the Sessions court. | Bullet now says that, with Section 438 CrPC (Section 482 BNSS from 1 July 2024). |
| C10 | Grounding prompt | Its false-premise example said "such as an internship", written when I had none; it could push the bot to deny my real internships. | Independent review before the v5 run. | "an internship or job the profile does not list", plus an EXPERIENCE rule; v5 A27 described both internships. |
| C11 | Coding agent (Claude Code) | The four annotations of both internships, except the limits I confirmed, were drafted from my bullets. | Marked here. | I approved them as drafts on December 14; I will be ready to explain them in my own words at the defense. |
