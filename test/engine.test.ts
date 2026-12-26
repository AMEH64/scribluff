import { beforeEach, describe, expect, it } from "vitest";
import {
  AWAY_MS,
  DRAWING_MS,
  LATE_MS,
  MAX_PLAYERS,
  MAX_TITLE,
  SCORES_MS,
  TITLING_MS,
  VOTING_MS,
} from "../src/game/constants.ts";
import * as engine from "../src/game/engine.ts";
import { PROMPTS } from "../src/game/prompts.ts";
import type { GameState, Turn } from "../src/game/types.ts";

let now: number;
let seed: number;
let g: GameState;

/** Small repeatable generator, so a failing test fails the same way twice. */
function random() {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
}
const tick = () => engine.tick(g, now, random);
const turn = () => engine.currentTurn(g) as Turn;
const guessers = () => g.players.filter((p) => p.id !== turn().artistId);

function seat(...names: string[]) {
  for (const name of names) engine.join(g, name, name.toLowerCase(), `secret-${name}`);
}
function begin() {
  engine.start(g, g.players[0]!.id, now, random);
}
function drawAll(except: string[] = []) {
  for (const t of g.turns) {
    if (!except.includes(t.artistId)) engine.sketch(g, t.artistId, t.id, true, true);
  }
  tick();
}
function titleAll() {
  for (const p of guessers()) engine.submitTitle(g, p.id, turn().id, `bluff by ${p.id}`);
  tick();
}
function voteAll(pick: (playerId: string) => string) {
  for (const p of guessers()) engine.vote(g, p.id, turn().id, pick(p.id));
  tick();
}
const truthId = () => turn().options.find((o) => o.truth)!.id;
const optionBy = (id: string) => turn().options.find((o) => o.authors.includes(id))!.id;
function runOutTimer() {
  now = g.deadline! + LATE_MS;
  tick();
}

beforeEach(() => {
  now = 1_000_000;
  seed = 42;
  g = engine.createGame("BCDF", now);
});

describe("lobby", () => {
  it("rejects blank, long, and duplicate names", () => {
    seat("Ana");
    expect(() => seat("  ")).toThrow(/Pick a name/);
    expect(() => seat("Thirteen char")).toThrow(/Pick a name/);
    expect(() => seat("ANA")).toThrow(/already has that name/);
  });

  it("holds eight players with different slots", () => {
    for (let i = 0; i < MAX_PLAYERS; i++) seat(`P${i}`);
    expect(new Set(g.players.map((p) => p.slot)).size).toBe(MAX_PLAYERS);
    expect(() => seat("Late")).toThrow(/full/);
  });

  it("needs three players and the lead to start", () => {
    seat("Ana", "Bo");
    expect(begin).toThrow(/at least 3/);
    seat("Cy");
    engine.start(g, "bo", now, random);
    expect(g.phase).toBe("lobby");
    begin();
    expect(g.phase).toBe("drawing");
    expect(() => seat("Dee")).toThrow(/started/);
  });

  it("passes the lead on when the first player stays away", () => {
    seat("Ana", "Bo");
    engine.setConnected(g, "ana", false, now);
    expect(engine.leadId(g, now + AWAY_MS - 1)).toBe("ana");
    expect(engine.leadId(g, now + AWAY_MS)).toBe("bo");
  });

  it("lets only the lead remove players", () => {
    seat("Ana", "Bo", "Cy");
    expect(engine.kick(g, "bo", "cy", now)).toBe(false);
    expect(engine.kick(g, "ana", "cy", now)).toBe(true);
    expect(g.players.map((p) => p.id)).toEqual(["ana", "bo"]);
  });
});

describe("a turn", () => {
  beforeEach(() => {
    seat("Ana", "Bo", "Cy", "Dee");
    begin();
  });

  it("deals everyone a different prompt", () => {
    expect(new Set(g.turns.map((t) => t.prompt)).size).toBe(4);
  });

  it("moves on once everyone has drawn, titled, and voted", () => {
    drawAll();
    expect(g.phase).toBe("titling");
    titleAll();
    expect(g.phase).toBe("voting");
    voteAll(truthId);
    expect(g.phase).toBe("reveal");
  });

  it("skips players who drew nothing", () => {
    const [idle] = g.turns;
    drawAll([idle!.artistId]);
    expect(g.phase).toBe("drawing");
    runOutTimer();
    expect(g.phase).toBe("titling");
    expect(g.turns).toHaveLength(3);
  });

  it("uses a saved drawing when time runs out", () => {
    const [t] = g.turns;
    engine.sketch(g, t!.artistId, t!.id, true, false);
    runOutTimer();
    expect(g.turns.map((x) => x.id)).toEqual([t!.id]);
  });

  it("goes straight to the next round when nobody draws", () => {
    runOutTimer();
    expect([g.phase, g.round]).toEqual(["drawing", 2]);
  });

  it("scores a player who types the real title, and still lets them bluff", () => {
    drawAll();
    const [p, q, r] = guessers().map((x) => x.id) as [string, string, string];
    const artist = turn().artistId;
    const near = `  The ${turn().prompt.replace(/^(a|an|the) /, "").toUpperCase()}!! `;
    engine.submitTitle(g, p, turn().id, near);
    expect(() => engine.submitTitle(g, p, turn().id, near)).toThrow(/Make up a fake/);
    expect(turn().decoys).toEqual({});
    expect(engine.viewFor(g, now, p).you!.spotted).toBe(turn().prompt);
    for (const id of [undefined, q]) {
      expect(JSON.stringify(engine.viewFor(g, now, id))).not.toContain(turn().prompt);
    }
    titleAll();
    expect(g.phase).toBe("voting");
    expect(engine.viewFor(g, now).players.find((x) => x.id === p)!.done).toBe(true);
    engine.vote(g, q, turn().id, optionBy(p));
    engine.vote(g, r, turn().id, optionBy(p));
    tick();
    expect(g.phase).toBe("reveal");
    now = g.deadline!;
    tick();
    expect(turn().deltas).toEqual({ [p]: 1000 + 500 + 500, [artist]: 1000 });
  });

  it("matches titles despite spacing and plurals", () => {
    expect(engine.titleKey("Hotdogs")).toBe(engine.titleKey("a hot dog"));
    expect(engine.titleKey("mouse")).not.toBe(engine.titleKey("house"));
  });

  it("gives every title the same style", () => {
    drawAll();
    const [p] = guessers();
    engine.submitTitle(g, p!.id, turn().id, "  My  GREAT Title. ");
    expect(turn().decoys[p!.id]).toBe("my great title");
  });

  it("ignores the artist, repeat titles, and stale turns", () => {
    drawAll();
    const [p] = guessers();
    engine.submitTitle(g, turn().artistId, turn().id, "cheeky");
    engine.submitTitle(g, p!.id, "old-turn", "late");
    engine.submitTitle(g, p!.id, turn().id, "first");
    engine.submitTitle(g, p!.id, turn().id, "second");
    expect(turn().decoys).toEqual({ [p!.id]: "first" });
  });

  it("merges matching fakes and tops up to four options", () => {
    drawAll();
    for (const p of guessers()) engine.submitTitle(g, p.id, turn().id, "A big mess");
    tick();
    expect(turn().options).toHaveLength(4);
    const shared = turn().options.filter((o) => o.authors.length > 0);
    expect(shared).toHaveLength(1);
    expect(shared[0]!.authors).toHaveLength(3);
  });

  it("does not let players vote for their own title or vote twice", () => {
    drawAll();
    titleAll();
    const [p, q] = guessers();
    engine.vote(g, p!.id, turn().id, optionBy(p!.id));
    expect(turn().votes).toEqual({});
    engine.vote(g, p!.id, turn().id, optionBy(q!.id));
    engine.vote(g, p!.id, turn().id, truthId());
    expect(turn().votes).toEqual({ [p!.id]: optionBy(q!.id) });
  });

  it("scores spotters, the artist, and bluffers", () => {
    drawAll();
    titleAll();
    const artist = turn().artistId;
    const [a, b, c] = guessers().map((p) => p.id) as [string, string, string];
    const picks = { [a]: truthId(), [b]: optionBy(a), [c]: optionBy(a) };
    voteAll((id) => picks[id]!);
    expect(g.players.every((p) => p.score === 0)).toBe(true);
    now = g.deadline!;
    tick();
    expect(g.phase).toBe("scores");
    expect(turn().deltas).toEqual({ [a]: 1000 + 500 + 500, [artist]: 1000 });
  });

  it("waits briefly for a dropped player, then carries on", () => {
    drawAll();
    const [gone, ...rest] = guessers();
    engine.setConnected(g, gone!.id, false, now);
    for (const p of rest) engine.submitTitle(g, p.id, turn().id, `bluff by ${p.id}`);
    tick();
    expect(g.phase).toBe("titling");
    expect(engine.nextWake(g, now)).toBe(now + AWAY_MS);
    now += AWAY_MS;
    tick();
    expect(g.phase).toBe("voting");
  });

  it("does not race ahead when everyone has dropped", () => {
    for (const p of g.players) engine.setConnected(g, p.id, false, now);
    now += AWAY_MS;
    tick();
    expect(g.phase).toBe("drawing");
    expect(engine.nextWake(g, now)).toBe(1_000_000 + DRAWING_MS + LATE_MS);
  });
});

describe("a whole game", () => {
  it("runs every drawing in both rounds, then can start again", () => {
    seat("Ana", "Bo", "Cy");
    begin();
    const prompts = new Set<string>();
    let turns = 0;
    while (g.phase !== "final") {
      if (g.phase === "drawing") {
        for (const t of g.turns) prompts.add(t.prompt);
        drawAll();
      } else if (g.phase === "titling") titleAll();
      else if (g.phase === "voting") voteAll(truthId);
      else {
        if (g.phase === "scores") turns++;
        now = g.deadline!;
        tick();
      }
    }
    expect(turns).toBe(6);
    expect(prompts.size).toBe(6);
    // Each player spots four titles and has two drawings spotted by two people.
    expect(g.players.map((p) => p.score)).toEqual([8000, 8000, 8000]);
    expect(engine.nextWake(g, now)).toBeNull();

    engine.again(g, "bo", now);
    expect(g.phase).toBe("final");
    engine.again(g, "ana", now);
    expect(g.phase).toBe("lobby");
    begin();
    expect(g.players.every((p) => p.score === 0)).toBe(true);
    expect(g.turns.some((t) => prompts.has(t.prompt))).toBe(false);
  });

  it("finishes on timers alone", () => {
    seat("Ana", "Bo", "Cy");
    begin();
    engine.sketch(g, g.turns[0]!.artistId, g.turns[0]!.id, true, false);
    const seen: [string, number][] = [];
    while (g.phase !== "final") {
      seen.push([g.phase, g.deadline! - now]);
      now = engine.nextWake(g, now)!;
      tick();
    }
    expect(seen.map(([phase]) => phase)).toEqual([
      "drawing",
      "titling",
      "voting",
      "reveal",
      "scores",
      "drawing",
    ]);
    expect(seen[1]![1]).toBe(TITLING_MS);
    expect(seen[2]![1]).toBe(VOTING_MS);
    expect(seen[4]![1]).toBe(SCORES_MS);
  });
});

describe("what devices are told", () => {
  /** The same facts in every view that no device may learn before the reveal. */
  function expectNoSpoilers(playerId?: string) {
    const text = JSON.stringify(engine.viewFor(g, now, playerId));
    expect(text).not.toContain("secret-");
    expect(text).not.toContain("truth");
    expect(text).not.toContain("authors");
    expect(text).not.toContain("voters");
  }

  it("keeps prompts, authors, and tokens private until the reveal", () => {
    seat("Ana", "Bo", "Cy");
    begin();
    for (const p of g.players) {
      const own = g.turns.find((t) => t.artistId === p.id)!.prompt;
      const text = JSON.stringify(engine.viewFor(g, now, p.id));
      for (const t of g.turns) expect(text.includes(t.prompt)).toBe(t.prompt === own);
    }
    const tv = JSON.stringify(engine.viewFor(g, now));
    for (const t of g.turns) expect(tv).not.toContain(t.prompt);

    drawAll();
    expect(JSON.stringify(engine.viewFor(g, now))).not.toContain(turn().prompt);
    for (const p of guessers()) {
      expect(JSON.stringify(engine.viewFor(g, now, p.id))).not.toContain(turn().prompt);
    }
    titleAll();
    expectNoSpoilers();
    for (const p of g.players) expectNoSpoilers(p.id);

    voteAll(truthId);
    expect(engine.viewFor(g, now).reveal).toHaveLength(4);
    for (const p of g.players) expectNoSpoilers(p.id);
  });
});

describe("prompts", () => {
  const levels = ["easy", "medium", "hard"] as const;

  it.each(levels)("at the %s level are unique, tidy, and fit a title", (level) => {
    const deck = PROMPTS[level];
    expect(deck.length).toBeGreaterThan(100);
    expect(new Set(deck.map(engine.titleKey)).size).toBe(deck.length);
    for (const p of deck) {
      expect(engine.tidyTitle(p)).toBe(p);
      expect(p.length).toBeLessThanOrEqual(MAX_TITLE);
    }
  });

  it("don't lean on the same idea", () => {
    for (const level of ["medium", "hard"] as const) {
      const uses = new Map<string, number>();
      for (const p of PROMPTS[level]) {
        for (const word of new Set(p.match(/[\p{L}']{4,}/gu))) {
          if (word !== "with" && word !== "that") uses.set(word, (uses.get(word) ?? 0) + 1);
        }
      }
      const most = Math.max(...uses.values());
      expect(most / PROMPTS[level].length).toBeLessThan(0.04);
    }
  });

  it("never start with an article, and neither do fakes", () => {
    for (const p of levels.flatMap((l) => PROMPTS[l])) expect(p).not.toMatch(/^an? /);
    seat("Ana", "Bo", "Cy");
    begin();
    drawAll();
    const [p] = guessers();
    engine.submitTitle(g, p!.id, turn().id, "An old boot");
    expect(turn().decoys[p!.id]).toBe("old boot");
  });

  it.each(levels)("and the game's own fakes come from the %s level", (level) => {
    seat("Ana", "Bo", "Cy");
    engine.setSettings(g, "bo", { rounds: 1, level: "hard" }, now);
    expect(g.level).toBe("medium");
    engine.setSettings(g, "ana", { rounds: 1, level }, now);
    begin();
    drawAll();
    runOutTimer();
    expect(turn().options).toHaveLength(4);
    for (const o of turn().options) expect(PROMPTS[level]).toContain(o.text);
  });
});
