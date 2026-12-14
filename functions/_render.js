// Pure page renderer: profile.json in, a full HTML page out. Every profile string is escaped.
// The page is complete without JavaScript; /chat.js only adds the chatbot.

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

// Only https: links from the profile; anything else (javascript:, data:) renders as no link.
export const safeUrl = (u) => (/^https:\/\//i.test(String(u ?? "")) ? String(u) : "");

const list = (items, fn) => (Array.isArray(items) ? items.map(fn).join("\n") : "");

const QUESTIONS = [
  ["What is this?", "what_is_this"],
  ["Why this choice?", "why_this_choice"],
  ["What breaks?", "what_breaks"],
  ["What did I learn?", "what_did_i_learn"],
];

function renderProject(p) {
  const repo = safeUrl(p.repo) ? `<li>Repo: <a href="${esc(p.repo)}">${esc(p.repo)}</a></li>` : "";
  return `<article id="${esc(p.id)}" class="project">
  <h3>${esc(p.name)}</h3>
  <ul class="facts">
    <li>When: ${esc(p.when)}</li>
    <li>Context: ${esc(p.context)}</li>
    <li>Team: ${esc(p.team)}</li>
    <li>My role: ${esc(p.my_role)}</li>
    <li>Stack: ${esc((p.stack || []).join(", "))}</li>
    ${repo}
  </ul>
  <dl>
${QUESTIONS.map(([label, key]) => `    <dt>${label}</dt><dd>${esc(p[key])}</dd>`).join("\n")}
  </dl>
</article>`;
}

// Work outside the software projects (for example an internship). It is not evidence for a shipped skill.
function renderExperience(e) {
  const did = (e.what_i_did || []).map((d) => `    <li>${esc(d)}</li>`).join("\n");
  return `<article id="${esc(e.id)}" class="project experience">
  <h3>${esc(e.role)}, ${esc(e.organization)}</h3>
  <ul class="facts">
    <li>Type: ${esc(e.type)}</li>
    <li>When: ${esc(e.when)}</li>
    <li>Where: ${esc(e.where)}</li>
    <li>Tools: ${esc((e.tools || []).join(", "))}</li>
    ${e.team ? `<li>Team: ${esc(e.team)}</li>` : ""}
    ${e.public_evidence ? `<li>Public evidence: ${esc(e.public_evidence)}</li>` : ""}
  </ul>
  <h4>What I did</h4>
  <ul>
${did}
  </ul>
  <dl>
${QUESTIONS.map(([label, key]) => `    <dt>${label}</dt><dd>${esc(e[key])}</dd>`).join("\n")}
  </dl>
</article>`;
}

function renderSkill(s) {
  const links = (s.evidence || []).map((id) => `<a href="#${esc(id)}">${esc(id)}</a>`).join(", ");
  return `<li><strong>${esc(s.skill)}</strong>: ${esc(s.depth)} <span class="evidence">Evidence: ${links}</span></li>`;
}

export function renderPage(profile) {
  const person = profile.person || {};
  const github = person.links?.github || "https://github.com/jeevgowda";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(person.name)}: ${esc(person.role)}. Projects, skills, and a chatbot that answers only from this profile.">
<title>${esc(person.name)}: portfolio</title>
<link rel="stylesheet" href="/styles.css">
<script src="/chat.js" defer></script>
</head>
<body>
<a class="skip-link" href="#main">Skip to main content</a>
<header>
  <h1>${esc(person.name)}</h1>
  <p class="role">${esc(person.role)}</p>
  <p>${esc(person.summary)}</p>
  ${safeUrl(github) ? `<p><a href="${esc(github)}">GitHub: ${esc(github)}</a></p>` : ""}
</header>
<main id="main">
<section aria-labelledby="ask-heading">
  <h2 id="ask-heading">Ask the chatbot</h2>
  <p class="note">Answers come only from the profile on this page; it says so when it does not know.</p>
  <noscript><p>The chatbot needs JavaScript. Everything else on this page works without it.</p></noscript>
  <form id="ask-form">
    <label for="question">Your question</label>
    <textarea id="question" name="question" rows="3" maxlength="1000" required></textarea>
    <button type="submit" id="ask-button">Ask</button>
  </form>
  <div id="chat-log" class="chat-log" role="log" aria-live="polite"></div>
</section>
<section aria-labelledby="projects-heading">
  <h2 id="projects-heading">Projects</h2>
${list(profile.projects, renderProject)}
</section>
${Array.isArray(profile.experience) && profile.experience.length ? `<section aria-labelledby="experience-heading">
  <h2 id="experience-heading">Experience</h2>
${list(profile.experience, renderExperience)}
</section>
` : ""}<section aria-labelledby="shipped-heading">
  <h2 id="shipped-heading">Shipped skills</h2>
  <ul>
${list(profile.shipped_skills, renderSkill)}
  </ul>
</section>
<section aria-labelledby="learning-heading">
  <h2 id="learning-heading">Learning (not shipped)</h2>
  <ul>
${list(profile.learning_goals, (g) => `<li><strong>${esc(g.skill)}</strong>: ${esc(g.where_i_am)}</li>`)}
  </ul>
</section>
<section aria-labelledby="notyet-heading">
  <h2 id="notyet-heading">Not yet</h2>
  <ul>
${list(profile.not_yet, (n) => `<li><strong>${esc(n.skill)}</strong>: ${esc(n.why)}</li>`)}
  </ul>
</section>
<section aria-labelledby="contact-heading">
  <h2 id="contact-heading">Contact</h2>
  <p>${esc(profile.contact)}</p>
</section>
</main>
<footer>
  <p>Profile as of ${esc(profile.as_of)}. Source: <a href="https://github.com/jeevgowda/cpsc415-portfolio">github.com/jeevgowda/cpsc415-portfolio</a></p>
</footer>
</body>
</html>
`;
}
