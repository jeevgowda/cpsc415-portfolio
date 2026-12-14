// The chatbot on the page: send the conversation to /api/ask and show each turn as plain text.
(() => {
  const form = document.getElementById("ask-form");
  const box = document.getElementById("question");
  const button = document.getElementById("ask-button");
  const log = document.getElementById("chat-log");
  if (!form || !box || !button || !log) return;

  const MAX_MESSAGES = 10; // the server keeps the last 10 too
  let conversation = [];

  // textContent only: an answer is never parsed as HTML.
  function show(who, text, cls) {
    const p = document.createElement("p");
    p.className = cls;
    const label = document.createElement("strong");
    label.textContent = who + " ";
    p.append(label, document.createTextNode(text));
    log.append(p);
  }

  async function ask(question) {
    conversation.push({ role: "user", content: question });
    conversation = conversation.slice(-MAX_MESSAGES);
    // The server rejects bodies over 16 KB: drop the oldest turns until the request fits.
    while (conversation.length > 1 && new Blob([JSON.stringify({ messages: conversation })]).size > 15000) {
      conversation.shift();
    }
    show("You:", question, "you");
    button.disabled = true;
    button.textContent = "Waiting…";
    log.setAttribute("aria-busy", "true");
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversation }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.answer) {
        conversation.pop(); // drop the unanswered question so the next turn still ends with the user
        show("Error:", data.error || `The request failed (${res.status}).`, "error");
        return;
      }
      conversation.push({ role: "assistant", content: data.answer });
      show("Assistant:", data.answer, "assistant");
    } catch {
      conversation.pop();
      show("Error:", "Could not reach the server.", "error");
    } finally {
      button.disabled = false;
      button.textContent = "Ask";
      log.setAttribute("aria-busy", "false");
      box.focus(); // a disabled button loses focus; bring it back to the question box
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const question = box.value.trim();
    if (!question || button.disabled) return;
    box.value = "";
    ask(question);
  });

  // Enter sends; Shift+Enter makes a new line.
  box.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
})();
