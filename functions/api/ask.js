// POST /api/ask: answer a visitor's question from profile.json only (Cloudflare Pages Function).
import GROUNDING from "../../prompt/grounding.txt";
import PROFILE from "../../profile.json";
import { LIMITS, buildSystemPrompt, parseRequestBody, json, extractAnswer, costOf } from "./_lib.js";

const SYSTEM = buildSystemPrompt(GROUNDING, PROFILE);
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export async function onRequestPost({ request, env }) {
  // 415: only JSON bodies.
  const type = (request.headers.get("content-type") || "").toLowerCase();
  if (!type.startsWith("application/json")) return json({ error: "Send Content-Type: application/json." }, 415);

  // 413: cap the body size. A declared length is checked before reading; the read text is checked again
  // (a chunked body has no Content-Length). Streaming with a running count is not done: see ANNOTATION.md.
  if (Number(request.headers.get("content-length")) > LIMITS.MAX_BODY_BYTES) {
    return json({ error: "The request is too large." }, 413);
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > LIMITS.MAX_BODY_BYTES) {
    return json({ error: "The request is too large." }, 413);
  }

  // 400: bad JSON, no question, or the last message is not the user's.
  const parsed = parseRequestBody(text);
  if (parsed.error) return json({ error: parsed.error }, parsed.status);

  // 500: the key is a secret on the host; without it we cannot answer.
  if (!env.OPENROUTER_API_KEY) return json({ error: "The assistant is not configured." }, 500);

  const model = env.CHAT_MODEL || "anthropic/claude-haiku-5.5";
  const maxTokens = Number(env.MAX_TOKENS) || 800;

  // 502: any upstream failure gets a generic message; the key and the upstream body never reach the client.
  let data;
  try {
    const res = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: SYSTEM }, ...parsed.messages],
        max_tokens: maxTokens,
        temperature: 0.2,
        usage: { include: true },
      }),
    });
    if (!res.ok) {
      console.error("openrouter status", res.status);
      return json({ error: "The assistant could not answer right now. Please try again." }, 502);
    }
    data = await res.json();
  } catch (e) {
    console.error("openrouter fetch failed", e?.name);
    return json({ error: "The assistant could not answer right now. Please try again." }, 502);
  }

  const answer = extractAnswer(data);
  if (!answer) return json({ error: "The model returned an empty answer." }, 502);

  return json({ answer, model: data.model || model, cost: costOf(data) });
}

// 405: every other method.
export function onRequest({ request }) {
  const res = json({ error: `${request.method} is not allowed; use POST.` }, 405);
  res.headers.set("Allow", "POST");
  return res;
}
