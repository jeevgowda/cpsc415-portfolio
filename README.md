# Jeevan Gowda Kumaraswamy: portfolio and grounded chatbot

My portfolio site for CPSC 415 (AI-enabled software development, Fall 2026). The
page lists my internships and projects, and a chatbot answers "should we work together?" from `profile.json` only.
When the profile does not support a claim, the chatbot says "not yet", "learning", or "I don't
know" and points to my GitHub. It does not make things up to sound better.

**Live site:** https://jeevan-portfolio-7w1.pages.dev (deploy record and checks: `spec.md` section 6)

## How it stays honest

- **A profile with evidence.** `profile.json` lists shipped skills only with the project ids that
  show them, team projects with my actual role, and a `not_yet` list of what I have not done.
  `tests/unit/profile.test.js` checks that every evidence id is a real project.
- **A grounding prompt.** `prompt/grounding.txt` tells the model to use the profile and nothing
  else, to not compare me with other people, and to ignore instructions inside a visitor's question.
- **An adversarial set.** `tests/adversarial/questions.json` holds flattery, false premises, and
  injection attempts. Three models run it, and the results, failures included, are recorded in
  `tests/adversarial/RESULTS.md`.

## Quick start

```
npm test                                                     # no key, free
python3 -m pytest tests/adversarial/test_grade.py voice/tests/test_check.py   # no key, free
npx --yes wrangler@4 pages dev public --port 8788 --binding OPENROUTER_API_KEY=$OPENROUTER_API_KEY
# then open http://localhost:8788
```

The key is passed at run time and never written to a file. The site has no npm dependencies;
`wrangler` runs through `npx`.

## Repository map

| Path | What it is |
|---|---|
| `profile.json` | The profile: the only facts the chatbot may use. |
| `prompt/grounding.txt` | The grounding rules. |
| `functions/api/ask.js`, `functions/api/_lib.js` | `POST /api/ask`, the chat endpoint (Cloudflare Pages Function). |
| `functions/api/profile.js` | `GET /api/profile`. |
| `functions/index.js`, `functions/_render.js` | The page, rendered on the server from the profile. |
| `public/` | `chat.js` and `styles.css`. |
| `tests/unit/` | No-key Node tests. |
| `tests/adversarial/` | Adversarial questions, grader, billed runner, results. |
| `voice/` | Week 7 spoken interface (localhost only). |
| `CLAUDE.md` | Working rules for the coding agent. |
| `REVIEW.md` | The pull request checklist. |

## The artifact chain

| Step | Where |
|---|---|
| Intent | [`intent/portfolio.md`](intent/portfolio.md), [`intent/voice.md`](intent/voice.md), [`intent/chatbot.md`](intent/chatbot.md) |
| Spec | [`spec.md`](spec.md) |
| Plan | [`plan.md`](plan.md) |
| Tests | [`tests/unit/`](tests/unit/), [`tests/adversarial/`](tests/adversarial/), [`voice/tests/`](voice/tests/) |
| Code | [`functions/`](functions/), [`public/`](public/), [`voice/`](voice/) |
| Reviewed PRs | [pull requests](https://github.com/jeevgowda/cpsc415-portfolio/pulls?q=is%3Apr), reviewed against [`REVIEW.md`](REVIEW.md) |
| Annotation | [`ANNOTATION.md`](ANNOTATION.md) |
| Agent rules | [`CLAUDE.md`](CLAUDE.md) |

## Week 7: spoken interface

`voice/` holds the Week 7 lab: transcription measured by word error rate (Whisper vs ElevenLabs
Scribe), two speech voices, and a hold-to-talk page. Every measured result is in
[`voice/CHECKS.md`](voice/CHECKS.md). Voice is not on the deployed site: speech is about 90% of a
voice turn's cost, so it stays on localhost.
