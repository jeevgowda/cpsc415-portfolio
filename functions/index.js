// GET /: the portfolio page, rendered from profile.json so the page and the chatbot share one source.
import PROFILE from "../profile.json";
import { renderPage } from "./_render.js";

export function onRequestGet() {
  return new Response(renderPage(PROFILE), {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}
