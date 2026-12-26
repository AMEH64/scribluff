import {
  AWAY_MS,
  DRAWING_MS,
  LATE_MS,
  MAX_NAME,
  MAX_PLAYERS,
  MAX_TITLE,
  MIN_OPTIONS,
  MIN_PLAYERS,
  POINTS_ARTIST,
  POINTS_BLUFF,
  POINTS_SPOTTED,
  REVEAL_BLUFF_MS,
  REVEAL_INTRO_MS,
  REVEAL_TRUTH_MS,
  SCORES_MS,
  TITLING_MS,
  VOTING_MS,
} from "./constants.ts";
import { PROMPTS } from "./prompts.ts";
import type {
  ErrorCode,
  GameState,
  Level,
  Phase,
  Player,
  RevealOption,
  Settings,
  TitleOption,
  Turn,
  View,
} from "./types.ts";

// The rules. Nothing here reads a clock, a network, or storage: callers pass the time
// and a source of randomness, then save the state they get back.

export type Random = () => number;

export class RuleError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export function createGame(code: string, now: number): GameState {
  return {
    code,
    phase: "lobby",
    phaseStartedAt: now,
    deadline: null,
    rounds: 2,
    level: "medium",
    round: 0,
    players: [],
    turns: [],
    turnIndex: 0,
    usedPrompts: [],
    touchedAt: now,
  };
}

// Players

export function join(g: GameState, rawName: string, id: string, token: string): Player {
  if (g.phase !== "lobby") {
    throw new RuleError("in-progress", "This game has started. You can join when it ends.");
  }
  const name = rawName.replace(/\s+/g, " ").trim();
  if (!name || [...name].length > MAX_NAME) {
    throw new RuleError("bad-name", `Pick a name of 1 to ${MAX_NAME} characters.`);
  }
  if (g.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    throw new RuleError("name-taken", "Someone here already has that name. Try another.");
  }
  if (g.players.length >= MAX_PLAYERS) {
    throw new RuleError("room-full", `This room is full. It holds ${MAX_PLAYERS} players.`);
  }
  let slot = 0;
  while (g.players.some((p) => p.slot === slot)) slot++;
  const player: Player = { id, token, name, slot, score: 0, disconnectedAt: null };
  g.players.push(player);
  return player;
}

export function setConnected(g: GameState, playerId: string, connected: boolean, now: number) {
  const player = findPlayer(g, playerId);
  if (!player) return;
  if (connected) player.disconnectedAt = null;
  else player.disconnectedAt ??= now;
}

/** The longest-standing player who is still around. */
export function leadId(g: GameState, now: number): string | undefined {
  return (g.players.find((p) => isActive(p, now)) ?? g.players[0])?.id;
}

function isActive(p: Player, now: number) {
  return p.disconnectedAt === null || now - p.disconnectedAt < AWAY_MS;
}

function findPlayer(g: GameState, id: string) {
  return g.players.find((p) => p.id === id);
}

export function kick(g: GameState, byId: string, playerId: string, now: number): boolean {
  if (g.phase !== "lobby" || leadId(g, now) !== byId || byId === playerId) return false;
  const before = g.players.length;
  g.players = g.players.filter((p) => p.id !== playerId);
  return g.players.length < before;
}

export function setSettings(g: GameState, byId: string, settings: Settings, now: number) {
  if (g.phase !== "lobby" || leadId(g, now) !== byId) return;
  g.rounds = settings.rounds;
  g.level = settings.level;
}

// Playing

export function start(g: GameState, byId: string, now: number, random: Random) {
  if (g.phase !== "lobby" || leadId(g, now) !== byId) return;
  if (g.players.length < MIN_PLAYERS) {
    throw new RuleError("too-few-players", `You need at least ${MIN_PLAYERS} players.`);
  }
  for (const p of g.players) p.score = 0;
  g.round = 0;
  startRound(g, now, random);
}

export function again(g: GameState, byId: string, now: number) {
  if (g.phase !== "final" || leadId(g, now) !== byId) return;
  g.turns = [];
  g.turnIndex = 0;
  g.round = 0;
  enter(g, "lobby", now, null);
}

/** Records progress on a drawing. Returns false if the drawing should not be stored. */
export function sketch(
  g: GameState,
  playerId: string,
  turnId: string,
  inked: boolean,
  done: boolean,
): boolean {
  if (g.phase !== "drawing") return false;
  const turn = g.turns.find((t) => t.id === turnId && t.artistId === playerId);
  if (!turn || turn.submitted) return false;
  turn.inked = inked;
  if (done && inked) turn.submitted = true;
  return true;
}

export function submitTitle(g: GameState, playerId: string, turnId: string, raw: string) {
  const turn = currentTurn(g);
  if (g.phase !== "titling" || turn?.id !== turnId) return;
  if (turn.artistId === playerId || !findPlayer(g, playerId) || turn.decoys[playerId]) return;
  const text = tidyTitle(raw);
  if (!titleKey(text) || [...text].length > MAX_TITLE) {
    throw new RuleError("bad-title", `Write a title of 1 to ${MAX_TITLE} characters.`);
  }
  if (titleKey(text) === titleKey(turn.prompt)) {
    if (turn.spotted.includes(playerId)) {
      throw new RuleError("bad-title", "That's the real title again. Make up a fake one.");
    }
    turn.spotted.push(playerId);
    return;
  }
  turn.decoys[playerId] = text;
}

export function vote(g: GameState, playerId: string, turnId: string, optionId: string) {
  const turn = currentTurn(g);
  if (g.phase !== "voting" || turn?.id !== turnId) return;
  if (turn.artistId === playerId || !findPlayer(g, playerId) || turn.votes[playerId]) return;
  const option = turn.options.find((o) => o.id === optionId);
  if (!option || option.authors.includes(playerId)) return;
  turn.votes[playerId] = optionId;
}

/** Moves the game on if a phase is finished. Call it after every action and wake-up. */
export function tick(g: GameState, now: number, random: Random) {
  // One wake-up can end several phases, for example a round in which nobody drew.
  while (g.deadline !== null && (now >= g.deadline + lateAllowance(g.phase) || allDone(g, now))) {
    advance(g, now, random);
  }
}

function lateAllowance(phase: Phase) {
  return phase === "drawing" || phase === "titling" || phase === "voting" ? LATE_MS : 0;
}

/** When `tick` next needs to run if nobody does anything, or null if never. */
export function nextWake(g: GameState, now: number): number | null {
  const times: number[] = [];
  if (g.deadline !== null) times.push(g.deadline + lateAllowance(g.phase));
  for (const p of g.players) {
    if (p.disconnectedAt !== null && isActive(p, now)) times.push(p.disconnectedAt + AWAY_MS);
  }
  return times.length ? Math.min(...times) : null;
}

function advance(g: GameState, now: number, random: Random) {
  switch (g.phase) {
    case "drawing":
      g.turns = g.turns.filter((t) => t.inked);
      g.turnIndex = 0;
      if (g.turns.length) enter(g, "titling", now, TITLING_MS);
      else endRound(g, now, random);
      return;
    case "titling": {
      const turn = g.turns[g.turnIndex]!;
      turn.options = buildOptions(turn, g.level, random);
      const truth = turn.options.find((o) => o.truth)!;
      for (const id of turn.spotted) turn.votes[id] = truth.id;
      enter(g, "voting", now, VOTING_MS);
      return;
    }
    case "voting":
      enter(g, "reveal", now, revealDuration(g.turns[g.turnIndex]!));
      return;
    case "reveal": {
      const turn = g.turns[g.turnIndex]!;
      turn.deltas = scoreTurn(turn);
      for (const p of g.players) p.score += turn.deltas[p.id] ?? 0;
      enter(g, "scores", now, SCORES_MS);
      return;
    }
    case "scores":
      if (g.turnIndex + 1 < g.turns.length) {
        g.turnIndex++;
        enter(g, "titling", now, TITLING_MS);
      } else {
        endRound(g, now, random);
      }
      return;
    case "lobby":
    case "final":
      return;
  }
}

function enter(g: GameState, phase: Phase, now: number, duration: number | null) {
  g.phase = phase;
  g.phaseStartedAt = now;
  g.deadline = duration === null ? null : now + duration;
}

function startRound(g: GameState, now: number, random: Random) {
  g.round++;
  const prompts = dealPrompts(g, random);
  g.turns = shuffle(g.players, random).map((p, i) => ({
    id: `r${g.round}t${i}-${Math.floor(random() * 1e9).toString(36)}`,
    artistId: p.id,
    prompt: prompts[i]!,
    submitted: false,
    inked: false,
    decoys: {},
    spotted: [],
    options: [],
    votes: {},
    deltas: {},
  }));
  g.turnIndex = 0;
  enter(g, "drawing", now, DRAWING_MS);
}

function endRound(g: GameState, now: number, random: Random) {
  if (g.round < g.rounds) startRound(g, now, random);
  else enter(g, "final", now, null);
}

function dealPrompts(g: GameState, random: Random): string[] {
  let fresh = PROMPTS[g.level].filter((p) => !g.usedPrompts.includes(p));
  if (fresh.length < g.players.length) {
    g.usedPrompts = [];
    fresh = [...PROMPTS[g.level]];
  }
  const dealt = shuffle(fresh, random).slice(0, g.players.length);
  g.usedPrompts.push(...dealt);
  return dealt;
}

function buildOptions(turn: Turn, level: Level, random: Random): TitleOption[] {
  const options: TitleOption[] = [{ id: "", text: turn.prompt, truth: true, authors: [] }];
  for (const [playerId, text] of Object.entries(turn.decoys)) {
    const same = options.find((o) => titleKey(o.text) === titleKey(text));
    if (same) same.authors.push(playerId);
    else options.push({ id: "", text, truth: false, authors: [playerId] });
  }
  for (const text of shuffle(PROMPTS[level], random)) {
    if (options.length >= MIN_OPTIONS) break;
    if (options.some((o) => titleKey(o.text) === titleKey(text))) continue;
    options.push({ id: "", text, truth: false, authors: [] });
  }
  // Ids come from the shuffled order, so they say nothing about which title is real.
  return shuffle(options, random).map((o, i) => ({ ...o, id: `o${i}` }));
}

export function scoreTurn(turn: Turn): Record<string, number> {
  const deltas: Record<string, number> = {};
  const add = (id: string, points: number) => (deltas[id] = (deltas[id] ?? 0) + points);
  for (const [voterId, optionId] of Object.entries(turn.votes)) {
    const option = turn.options.find((o) => o.id === optionId);
    if (!option) continue;
    if (option.truth) {
      add(voterId, POINTS_SPOTTED);
      add(turn.artistId, POINTS_ARTIST);
    } else {
      for (const authorId of option.authors) add(authorId, POINTS_BLUFF);
    }
  }
  return deltas;
}

/** Fakes that fooled someone, least successful first, then the real title. */
export function revealOrder<T extends { id: string; truth: boolean; voters: string[] }>(
  options: T[],
): T[] {
  const picked = options.filter((o) => !o.truth && o.voters.length > 0);
  picked.sort((a, b) => a.voters.length - b.voters.length || a.id.localeCompare(b.id));
  return [...picked, ...options.filter((o) => o.truth)];
}

function revealOptions(turn: Turn): RevealOption[] {
  return turn.options.map((o) => ({
    ...o,
    voters: Object.keys(turn.votes).filter((id) => turn.votes[id] === o.id),
  }));
}

function revealDuration(turn: Turn) {
  const bluffs = revealOrder(revealOptions(turn)).length - 1;
  return REVEAL_INTRO_MS + bluffs * REVEAL_BLUFF_MS + REVEAL_TRUTH_MS;
}

// Who is done

export function currentTurn(g: GameState): Turn | undefined {
  const showing = ["titling", "voting", "reveal", "scores"].includes(g.phase);
  return showing ? g.turns[g.turnIndex] : undefined;
}

function hasWork(g: GameState, p: Player): boolean {
  if (g.phase === "drawing") return g.turns.some((t) => t.artistId === p.id);
  if (g.phase === "titling" || g.phase === "voting") return currentTurn(g)?.artistId !== p.id;
  return false;
}

function hasFinished(g: GameState, p: Player): boolean {
  if (g.phase === "drawing") return g.turns.some((t) => t.artistId === p.id && t.submitted);
  const turn = currentTurn(g);
  if (g.phase === "titling") return !!turn?.decoys[p.id];
  if (g.phase === "voting") return !!turn?.votes[p.id];
  return false;
}

function allDone(g: GameState, now: number): boolean {
  if (g.phase !== "drawing" && g.phase !== "titling" && g.phase !== "voting") return false;
  const workers = g.players.filter((p) => hasWork(g, p));
  // If everyone has dropped, wait for the timer instead of racing through the game.
  if (!workers.some((p) => hasFinished(g, p))) return false;
  return workers.every((p) => hasFinished(g, p) || !isActive(p, now));
}

// Views

/** Builds what one device may see. Pass no player for a shared screen. */
export function viewFor(g: GameState, now: number, playerId?: string): View {
  const lead = leadId(g, now);
  const turn = currentTurn(g);
  const view: View = {
    code: g.code,
    phase: g.phase,
    now,
    phaseStartedAt: g.phaseStartedAt,
    deadline: g.deadline,
    rounds: g.rounds,
    level: g.level,
    round: g.round,
    players: g.players.map((p) => ({
      id: p.id,
      name: p.name,
      slot: p.slot,
      score: p.score,
      connected: p.disconnectedAt === null,
      lead: p.id === lead,
      done: !hasWork(g, p) || hasFinished(g, p),
    })),
  };
  if (turn) {
    view.turn = {
      id: turn.id,
      artistId: turn.artistId,
      index: g.turnIndex,
      total: g.turns.length,
    };
    if (g.phase === "voting") {
      view.options = turn.options.map(({ id, text }) => ({ id, text }));
    }
    if (g.phase === "scores" || (g.phase === "reveal" && !playerId)) {
      view.reveal = revealOptions(turn);
    }
    if (g.phase === "scores") view.deltas = turn.deltas;
  }
  if (playerId) {
    view.you = { id: playerId };
    if (g.phase === "drawing") {
      const own = g.turns.find((t) => t.artistId === playerId);
      if (own) Object.assign(view.you, { prompt: own.prompt, turnId: own.id });
    } else if (turn) {
      if (turn.artistId === playerId) view.you.prompt = turn.prompt;
      if (turn.spotted.includes(playerId)) view.you.spotted = turn.prompt;
      if (turn.decoys[playerId]) view.you.title = turn.decoys[playerId];
      if (turn.votes[playerId]) view.you.vote = turn.votes[playerId];
      const own = turn.options.find((o) => o.authors.includes(playerId));
      if (own) view.you.ownOptionId = own.id;
    }
  }
  return view;
}

// Text

/**
 * Gives every title the same style, so capitals, full stops, or a leading "a" don't give
 * one away. Prompts never start with "a" or "an".
 */
export function tidyTitle(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!,;:]+$/, "")
    .toLowerCase()
    .replace(/^an? (?=.)/, "");
}

/**
 * Two titles with the same key count as the same title. Spacing and a plural "s" don't
 * matter, so "hotdogs" matches "a hot dog".
 */
export function titleKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019']/g, "")
    .replace(/[^\p{L}\p{N}\p{Extended_Pictographic}]+/gu, " ")
    .trim()
    .replace(/^(a|an|the) /, "")
    .replaceAll(" ", "")
    .replace(/(?<=...)s$/, "");
}

function shuffle<T>(items: readonly T[], random: Random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
