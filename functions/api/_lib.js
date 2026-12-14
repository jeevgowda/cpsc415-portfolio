// Pure helpers for /api/ask. No file imports here, so Node's test runner can load this file directly.

export const LIMITS = { MAX_MESSAGES: 10, MAX_CHARS: 1000, MAX_BODY_BYTES: 16384 };

// The system prompt: the grounding rules, then the whole profile as JSON. voice/server.py builds the same thing.
export function buildSystemPrompt(groundingText, profile) {
  return groundingText.trim() + "\n\nPROFILE (JSON):\n" + JSON.stringify(profile, null, 1);
}

// Turn the request body text into a clean conversation, or say why we cannot.
// Accepts {"messages":[...]} or the shorthand {"question":"..."}.
// Over 10 messages: we keep the LAST 10 (the newest turns matter most), we do not reject.
export function parseRequestBody(text) {
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return { error: "The request body is not valid JSON.", status: 400 };
  }
  if (!body || typeof body !== "object") return { error: "The request body must be a JSON object.", status: 400 };

  let raw;
  if (Array.isArray(body.messages)) raw = body.messages;
  else if (typeof body.question === "string") raw = [{ role: "user", content: body.question }];
  else return { error: 'Send {"messages":[...]} or {"question":"..."}.', status: 400 };

  const messages = raw
    .filter((m) => m && typeof m.content === "string")
    .map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user", // only two roles; a visitor cannot send "system"
      content: m.content.trim().slice(0, LIMITS.MAX_CHARS),
    }))
    .filter((m) => m.content.length > 0)
    .slice(-LIMITS.MAX_MESSAGES);

  if (messages.length === 0) return { error: "Ask a question first.", status: 400 };
  if (messages[messages.length - 1].role !== "user") {
    return { error: "The last message must come from the user.", status: 400 };
  }
  return { messages };
}

// A JSON response that no cache keeps. No CORS headers: same-origin only.
export function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

// The model's text, or "" when there is none.
export function extractAnswer(data) {
  const content = data?.choices?.[0]?.message?.content;
  return typeof content === "string" ? content.trim() : "";
}

// OpenRouter reports cost in usage.cost when the request asks for usage:{include:true}.
export function costOf(data) {
  return data?.usage?.cost ?? null;
}
