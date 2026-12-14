// Unit tests for functions/_render.js with a small made-up profile (not Jeevan's real data).
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage, safeUrl } from "../../functions/_render.js";

const sample = {
  as_of: "2026-12-14",
  person: { name: "Test Person", role: "Student", summary: "A <script>alert(1)</script> summary & more", links: { github: "https://github.com/example" } },
  projects: [
    { id: "one", name: "Project One", when: "Fall 2025", context: "course", team: "solo", my_role: "all", stack: ["Java"], repo: "https://github.com/example/one",
      what_is_this: "a", why_this_choice: "b", what_breaks: "c", what_did_i_learn: "d" },
    { id: "two", name: "Project \"Two\"", when: "Fall 2025", context: "course", team: "team of 3", my_role: "ops", stack: ["Go"], repo: "https://github.com/example/two",
      what_is_this: "e", why_this_choice: "f", what_breaks: "g", what_did_i_learn: "h" },
  ],
  experience: [
    { id: "intern", type: "Intern<t>", role: "Intern <b>", organization: "Org & Co", where: "Ci<y>", when: "Sum<w>", tools: ["To<o>l"],
      what_i_did: ["Drafted <i>briefs</i>"], team: "solo <u>", public_evidence: "none & internal",
      what_is_this: "i<1>", why_this_choice: "j<2>", what_breaks: "k<3>", what_did_i_learn: "l<4>" },
  ],
  shipped_skills: [{ skill: "Java", evidence: ["one"], depth: "one class project" }],
  learning_goals: [{ skill: "Rust", where_i_am: "reading the book" }],
  not_yet: [{ skill: "Mobile apps", why: "Not started." }],
  unknown: ["salary"],
  contact: "GitHub only",
};

test("profile strings are HTML-escaped", () => {
  const html = renderPage(sample);
  assert.ok(!html.includes("<script>alert(1)</script>"));
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt; summary &amp; more"));
  assert.ok(html.includes("Project &quot;Two&quot;"));
});

test("every project and experience entry has the four question labels", () => {
  const html = renderPage(sample);
  for (const label of ["What is this?", "Why this choice?", "What breaks?", "What did I learn?"]) {
    const count = html.split(`<dt>${label}</dt>`).length - 1;
    assert.equal(count, sample.projects.length + sample.experience.length, label);
  }
});

test("experience renders escaped in its own section, and the section is omitted when empty", () => {
  const html = renderPage(sample);
  assert.match(html, /<h2 id="experience-heading">Internships<\/h2>/);
  assert.match(html, /<article id="intern" class="project experience">/);
  assert.ok(html.includes("Intern &lt;b&gt;, Org &amp; Co"));
  assert.ok(html.includes("<li>Drafted &lt;i&gt;briefs&lt;/i&gt;</li>"));
  assert.ok(!html.includes("<i>briefs</i>"));
  assert.ok(html.includes("<li>Team: solo &lt;u&gt;</li>"));
  assert.ok(html.includes("<li>Public evidence: none &amp; internal</li>"));
  for (const raw of ["<t>", "<y>", "<w>", "<o>", "<1>", "<2>", "<3>", "<4>"]) {
    assert.ok(!html.includes(raw), `${raw} was not escaped`);
    assert.ok(html.includes(raw.replace("<", "&lt;").replace(">", "&gt;")), `${raw} is missing`);
  }
  assert.ok(html.indexOf('id="main"') < html.indexOf("ask-heading"), "the chatbot comes first in main");
  assert.ok(html.indexOf("ask-heading") < html.indexOf("experience-heading"));
  assert.ok(html.indexOf("experience-heading") < html.indexOf("projects-heading"));
  const none = renderPage({ ...sample, experience: [] });
  assert.ok(!none.includes("experience-heading"));
  assert.ok(!renderPage({ ...sample, experience: undefined }).includes("experience-heading"));
});

test("page structure: lang, skip link, main, chat form, log region, evidence anchors", () => {
  const html = renderPage(sample);
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<a class="skip-link" href="#main">/);
  assert.match(html, /<main id="main">/);
  assert.match(html, /<label for="question">/);
  assert.match(html, /role="log" aria-live="polite"/);
  assert.match(html, /<article id="one"/);
  assert.match(html, /<a href="#one">one<\/a>/);
  assert.match(html, /<script src="\/chat.js" defer><\/script>/);
  assert.ok(html.includes("https://github.com/jeevgowda/cpsc415-portfolio"));
});

test("profile links render only with https:", () => {
  assert.equal(safeUrl("javascript:alert(1)"), "");
  assert.equal(safeUrl("https://github.com/jeevgowda"), "https://github.com/jeevgowda");
  const html = renderPage({ person: { name: "X", links: { github: "javascript:alert(1)" } },
    projects: [{ id: "p", name: "P", repo: "javascript:alert(2)", stack: [] }] });
  assert.ok(!html.includes("javascript:"), "an unsafe link was rendered");
});

test("the not-yet list is not rendered on the page, but the page links to the full profile", () => {
  const html = renderPage(sample);
  assert.ok(!html.includes("notyet-heading"));
  assert.ok(!html.includes("Mobile apps"), "a not_yet entry was rendered");
  assert.match(html, /<a href="\/api\/profile">/);
});
