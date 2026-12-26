export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
export const MAX_NAME = 12;
export const MAX_TITLE = 45;
export const MIN_OPTIONS = 4;

/** Drawings use a square grid with this many units on each side. */
export const CANVAS = 1000;
export const MAX_DRAWING_CHARS = 120_000;

/** Pen colours, all readable on white paper. Strokes store a place in this list. */
export const PALETTE = [
  { name: "Black", value: "#1b1b24" },
  { name: "Red", value: "#e03131" },
  { name: "Orange", value: "#f07a13" },
  { name: "Yellow", value: "#f5c400" },
  { name: "Green", value: "#2b8a1e" },
  { name: "Blue", value: "#1c64d9" },
  { name: "Purple", value: "#8138cf" },
  { name: "Pink", value: "#f06bb0" },
  { name: "Brown", value: "#8a5228" },
] as const;
/** The stroke colour that rubs out instead of drawing. */
export const ERASER = PALETTE.length;

export const POINTS_SPOTTED = 1000;
export const POINTS_ARTIST = 1000;
export const POINTS_BLUFF = 500;

export const DRAWING_MS = 90_000;
export const TITLING_MS = 45_000;
export const VOTING_MS = 30_000;
export const SCORES_MS = 8_000;

export const REVEAL_INTRO_MS = 1_500;
export const REVEAL_BLUFF_MS = 4_500;
export const REVEAL_TRUTH_MS = 6_000;

/** Lets work that phones send as the timer hits zero still arrive in time. */
export const LATE_MS = 1_500;
/** How long the room waits for a player who dropped before moving on. */
export const AWAY_MS = 15_000;
export const IDLE_MS = 2 * 60 * 60 * 1000;

/** No vowels, so codes don't spell words, and no Y, which reads as one. */
export const CODE_LETTERS = "BCDFGHJKLMNPQRSTVWXZ";
