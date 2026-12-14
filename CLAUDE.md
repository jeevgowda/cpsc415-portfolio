# CLAUDE.md: portfolio

Jeevan Gowda Kumaraswamy's portfolio site and its grounded chatbot (CPSC 415). The chatbot answers
"should we work together?" from `profile.json` only and says "not yet" or "I don't know" rather than
make anything up. The chain is intent/ → spec.md → plan.md → tests → code; see those files before
changing anything.

## Layout

| Path | What it is |
|---|---|
| `profile.json` | The profile: the only facts the chatbot may use (spec section 1). |
| `prompt/grounding.txt` | The grounding rules, prepended to the profile as the system prompt. |
| `functions/` | Cloudflare Pages Functions: `api/ask.js` (`POST /api/ask`), `api/profile.js`, the server-rendered page. |
| `public/` | Static files: `chat.js`, `styles.css`. |
| `tests/unit/` | No-key Node tests (`node --test`). |
| `tests/adversarial/` | The adversarial questions, the grader and its tests, the billed runner, results. |
| `voice/` | Week 7 spoken interface. Localhost only; not deployed. |

## Commands

```
npm test                                                     # no key, free
python3 -m pytest tests/adversarial/test_grade.py voice/tests/test_check.py   # no key, free
npx --yes wrangler@4 pages dev public --port 8788 --binding OPENROUTER_API_KEY=$OPENROUTER_API_KEY
python3 tests/adversarial/run.py ...                         # BILLED: by hand, once per model
npm run deploy                                               # Cloudflare Pages, project jeevan-portfolio
```

## Working rules

- No API key, token, or `.env` file is ever committed. The key lives in the
  environment (`OPENROUTER_API_KEY`) on the machine or host that runs the server.
- Every dependency is named in `spec.md` under Dependencies, with its reason,
  before it is installed. `.claude/hooks/guard.py` enforces this.
- Week 7: the spoken interface lives in voice/. Stages assigned: intent, spec,
  plan, tests. Week 7 was committed to main; from the final on, changes go through pull requests reviewed against REVIEW.md.
- Transcription and speech calls are billed. One transcription per clip, one
  speech call per answer, never a model call inside a loop of tests. Fixture
  clips are WAV; expected.json is written by a person before the model hears it.
- The spoken answer is the chatbot's answer: the refuse-to-fabricate rule
  applies to what is said aloud exactly as to what is typed.
- The profile is a record of shipped work. Every `shipped_skills` entry cites a
  project id as evidence. Anything aspirational goes in `learning_goals` or
  `not_yet`, never in `shipped_skills`. Internships go in `experience`, which is never
  evidence for a shipped skill.
- Never edit an expectation in `tests/adversarial/questions.json` to make a
  failing answer pass. Record the failure in `RESULTS.md`.
- The deployed site uses its own key, with a credit limit, stored as a
  Cloudflare Pages secret. Never the development key, never in a file.
- The adversarial runner is billed. Run it by hand, one call per question, no
  retry loops, and never from a test that runs on every change.
- Pull requests are reviewed against `REVIEW.md` before merge.
