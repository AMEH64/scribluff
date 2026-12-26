import { CANVAS, ERASER } from "./constants.ts";
import type { ClientMessage, Stroke } from "./types.ts";

/** Checks a message from a phone. Returns null for anything that doesn't fit the contract. */
export function parseClientMessage(raw: string): ClientMessage | null {
  let m: unknown;
  try {
    m = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(m)) return null;
  switch (m.t) {
    case "join":
      return typeof m.name === "string" ? { t: "join", name: m.name } : null;
    case "resume":
      return typeof m.token === "string" ? { t: "resume", token: m.token } : null;
    case "settings":
      return (m.rounds === 1 || m.rounds === 2) &&
        (m.level === "easy" || m.level === "medium" || m.level === "hard")
        ? { t: "settings", rounds: m.rounds, level: m.level }
        : null;
    case "kick":
      return typeof m.playerId === "string" ? { t: "kick", playerId: m.playerId } : null;
    case "start":
      return { t: "start" };
    case "again":
      return { t: "again" };
    case "title":
      return typeof m.turnId === "string" && typeof m.text === "string"
        ? { t: "title", turnId: m.turnId, text: m.text }
        : null;
    case "vote":
      return typeof m.turnId === "string" && typeof m.optionId === "string"
        ? { t: "vote", turnId: m.turnId, optionId: m.optionId }
        : null;
    case "sketch":
      return typeof m.turnId === "string" &&
        typeof m.done === "boolean" &&
        Array.isArray(m.strokes) &&
        m.strokes.every(isStroke)
        ? {
            t: "sketch",
            turnId: m.turnId,
            done: m.done,
            strokes: m.strokes.map(({ c, w, p }) => ({ c, w, p })),
          }
        : null;
    default:
      return null;
  }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isStroke(v: unknown): v is Stroke {
  return (
    isObject(v) &&
    Number.isInteger(v.c) &&
    (v.c as number) >= 0 &&
    (v.c as number) <= ERASER &&
    (v.w === 0 || v.w === 1) &&
    Array.isArray(v.p) &&
    v.p.length >= 2 &&
    v.p.length % 2 === 0 &&
    v.p.every((n) => Number.isInteger(n) && n >= 0 && n <= CANVAS)
  );
}
