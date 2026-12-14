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

test("every project has the four question labels", () => {
  const html = renderPage(sample);
  for (const label of ["What is this?", "Why this choice?", "What breaks?", "What did I learn?"]) {
    const count = html.split(`<dt>${label}</dt>`).length - 1;
    assert.equal(count, sample.projects.length, label);
  }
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
