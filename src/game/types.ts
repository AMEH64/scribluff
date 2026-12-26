export type Phase = "lobby" | "drawing" | "titling" | "voting" | "reveal" | "scores" | "final";

/** How hard the prompts are to draw. */
export type Level = "easy" | "medium" | "hard";

/** What the lead player chooses in the lobby. */
export interface Settings {
  rounds: 1 | 2;
  level: Level;
}

/** One stroke. `p` is a flat list of x, y pairs from 0 to CANVAS. */
export interface Stroke {
  /** A place in PALETTE, or ERASER. */
  c: number;
  w: 0 | 1;
  p: number[];
}

export interface Player {
  id: string;
  /** Secret that identifies this player's device. Never put it in a view. */
  token: string;
  name: string;
  slot: number;
  score: number;
  disconnectedAt: number | null;
}

export interface TitleOption {
  id: string;
  text: string;
  truth: boolean;
  /** Players who wrote this title. Empty for the real title and the game's own fakes. */
  authors: string[];
}

export interface Turn {
  id: string;
  artistId: string;
  prompt: string;
  submitted: boolean;
  inked: boolean;
  decoys: Record<string, string>;
  /** Players who typed the real title instead of a fake. Their vote is cast for them. */
  spotted: string[];
  options: TitleOption[];
  votes: Record<string, string>;
  /** Points won on this turn, filled in when the reveal ends. */
  deltas: Record<string, number>;
}

export interface GameState extends Settings {
  code: string;
  phase: Phase;
  phaseStartedAt: number;
  deadline: number | null;
  round: number;
  players: Player[];
  turns: Turn[];
  turnIndex: number;
  usedPrompts: string[];
  touchedAt: number;
}

// What devices see

export interface PlayerView {
  id: string;
  name: string;
  slot: number;
  score: number;
  connected: boolean;
  lead: boolean;
  /** Finished with this phase, or has nothing to do in it. */
  done: boolean;
}

export interface OptionView {
  id: string;
  text: string;
}

export interface RevealOption extends OptionView {
  truth: boolean;
  authors: string[];
  voters: string[];
}

export interface YouView {
  id: string;
  prompt?: string;
  turnId?: string;
  title?: string;
  /** The real title, once this player has typed it. */
  spotted?: string;
  ownOptionId?: string;
  vote?: string;
}

export interface View extends Settings {
  code: string;
  phase: Phase;
  now: number;
  phaseStartedAt: number;
  deadline: number | null;
  round: number;
  players: PlayerView[];
  you?: YouView;
  turn?: { id: string; artistId: string; index: number; total: number };
  options?: OptionView[];
  /** Shared screens get this from the reveal on; phones only once scores are out. */
  reveal?: RevealOption[];
  deltas?: Record<string, number>;
}

// Messages

export type ClientMessage =
  | { t: "join"; name: string }
  | { t: "resume"; token: string }
  | ({ t: "settings" } & Settings)
  | { t: "kick"; playerId: string }
  | { t: "start" }
  | { t: "sketch"; turnId: string; strokes: Stroke[]; done: boolean }
  | { t: "title"; turnId: string; text: string }
  | { t: "vote"; turnId: string; optionId: string }
  | { t: "again" };

export type ErrorCode =
  | "bad-name"
  | "name-taken"
  | "room-full"
  | "in-progress"
  | "bad-title"
  | "too-few-players";

export type ServerMessage =
  | { t: "welcome"; token: string; playerId: string }
  | { t: "view"; view: View }
  | { t: "drawing"; turnId: string; strokes: Stroke[] }
  | { t: "error"; code: ErrorCode; message: string };

export const CLOSE_REPLACED = 4000;
export const CLOSE_REMOVED = 4001;
export const CLOSE_NO_ROOM = 4004;
