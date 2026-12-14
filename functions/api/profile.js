// GET /api/profile: the same profile.json the chatbot answers from.
import PROFILE from "../../profile.json";
import { json } from "./_lib.js";

export function onRequestGet() {
  return json(PROFILE);
}
