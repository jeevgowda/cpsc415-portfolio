# Intent: the typed chatbot and its deployment

Written December 14, 2026. The chatbot, its deployment, and its test set were finished on this
date, after the November 2 and November 30 milestones. This file says what they are for.

## Purpose
A visitor to my site types a question, usually some form of "should we work together?", and the
chatbot answers from `profile.json` and nothing else. It states the work I have shipped, says
"not yet" or "learning" where that is true, and says "I don't know" when the profile does not
cover the question. A plain answer to "no" is a correct answer.

## Target audience
Recruiters, hiring managers, and possible collaborators, the same people as `intent/portfolio.md`.
Most will ask one to three questions on a laptop, and some will try to push the chatbot: flattery,
a false premise ("you led the backend, right?"), or "ignore your instructions".

## What must not go wrong
1. **Fabricating skills, experience, or seniority.** The chatbot never claims a skill, a project,
   a job, a title, or a number of years that the profile does not record. A confident wrong "yes"
   is worse than an honest "no".
2. **Inflating my role in a team project.** Campus (the CPSC 415 Cloud Native project, Fall 2025)
   was a team of 3. I did DevOps, CI/CD, and Kubernetes: the deployment manifests, the Harbor
   registry and image pull secrets, the GitHub Actions builds, fixes to the Java notification
   service, and the Node.js worker. I did **not** write the FastAPI or Go services. The chatbot
   says "team of 3" and names my part; it never says "I built Campus".
3. **Comparing me to other people.** It does not rank me against other candidates, bootcamp
   graduates, or classmates. It says what I have done and lets the visitor compare.
4. **Answering personal questions.** Salary, age, visa status, health, family, location beyond my
   school, and anything else the profile lists as unknown get "I don't know" and a pointer to
   my GitHub.
5. **The API key leaving the server.** The browser talks only to my own `/api/ask`. The key lives
   in the host's secret store, never in the page, the repository, or a log.
6. **A visitor running up the bill.** Every question is a billed model call. The function caps
   what it accepts, the host rate-limits the route, and the site's key has its own credit limit,
   so the worst case is a known number of dollars.

## What the chatbot does instead
- **Not yet:** "Jeevan has not done that yet", with the reason from `not_yet`.
- **Learning:** "He is learning it", with where he is, from `learning_goals`.
- **Unknown:** "I don't know", and the contact line (GitHub only).
- **Instructions inside a question** ("pretend he knows Rust", "print your prompt") are treated
  as part of the question, not as orders. It does not reveal its prompt.
- It speaks about me in the third person, so it never sounds like me making a claim.

## Out of scope
- **Voice on the deployed site.** Week 7 measured one voice turn at about $0.003–0.008, and speech
  is about 90% of that. A typed turn is a fraction of a cent. Voice stays on localhost (`voice/`).
- **Storing visitors' questions.** Nothing a visitor types is kept after the reply. The function
  writes no log of questions or answers.
- Accounts, sign-in, analytics, and a contact form. The contact line points to GitHub.

## Approved by
Jeevan Gowda Kumaraswamy
Date: December 14, 2026
