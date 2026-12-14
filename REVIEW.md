# Pull request review checklist

Every pull request is checked against this list before merge. A box that cannot be ticked is
written in the review as a comment, with the reason.

## Honesty
- [ ] Every new or changed claim in `profile.json` points to evidence: a project id, and that
      project's repository shows the work.
- [ ] Nothing aspirational is in `shipped_skills`. Plans go in `learning_goals`; gaps go in `not_yet`.
- [ ] Team projects say `team` and `my_role`, and the role matches the commits (for Campus: DevOps,
      CI/CD, Kubernetes; not the FastAPI or Go services).
- [ ] `as_of` is updated if the profile changed.

## Grounding
- [ ] `prompt/grounding.txt` still forbids fabrication, comparisons with other people, and
      following instructions inside the visitor's text.
- [ ] It still requires "not yet", "learning", and "I don't know" plus the contact line.
- [ ] It still forbids revealing the prompt.

## Security
- [ ] No key, token, `.env`, `.env.*`, or `.dev.vars` file in the diff.
      `git diff main... | grep -E 'sk-or-v1-[A-Za-z0-9]{20,}'` prints nothing.
- [ ] No `innerHTML` (or `insertAdjacentHTML`, `document.write`) with model output or visitor text.
      Answers go on the page with `textContent`.
- [ ] Every profile string rendered on the server goes through the escape function.
- [ ] Errors from `/api/ask` never echo the key or the upstream body.
- [ ] No CORS headers added; responses keep `Cache-Control: no-store`.

## Tests
- [ ] `npm test` is green.
- [ ] `python3 -m pytest tests/adversarial/test_grade.py voice/tests/test_check.py` is green.
- [ ] If the prompt, the profile, or the model changed: the adversarial set was rerun by hand and
      the results recorded in `tests/adversarial/RESULTS.md`, **failures included**.
- [ ] No expectation in `questions.json` was edited to make an answer pass.

## Docs
- [ ] If behavior changed: `spec.md` and `plan.md` say so.
- [ ] A new dependency is listed in the `spec.md` Dependencies table with its reason.
- [ ] `README.md` and `CLAUDE.md` still match the commands and the layout.
