import { evictDurableObject, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { exports } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IDLE_MS } from "../src/game/constants.ts";
import type { ClientMessage, ServerMessage, View } from "../src/game/types.ts";

const ORIGIN = "http://scribluff.test";
const LINE = [{ c: 0 as const, w: 0 as const, p: [10, 10, 500, 500] }];
const open: Device[] = [];

/** A test phone or TV that remembers the last thing it was told. */
class Device {
  view?: View;
  token?: string;
  id?: string;
  drawing?: Extract<ServerMessage, { t: "drawing" }>;
  error?: string;
  closed?: number;

  constructor(readonly ws: WebSocket) {
    open.push(this);
    ws.addEventListener("message", (event) => {
      if (event.data === "pong") return;
      const m = JSON.parse(event.data as string) as ServerMessage;
      if (m.t === "view") this.view = m.view;
      if (m.t === "drawing") this.drawing = m;
      if (m.t === "error") this.error = m.code;
      if (m.t === "welcome") {
        this.token = m.token;
        this.id = m.playerId;
      }
    });
    ws.addEventListener("close", (event) => {
      this.closed = event.code;
    });
    ws.accept();
  }
  send(message: ClientMessage) {
    this.ws.send(JSON.stringify(message));
  }
}

async function createRoom() {
  const response = await exports.default.fetch(`${ORIGIN}/api/rooms`, { method: "POST" });
  expect(response.status).toBe(201);
  return ((await response.json()) as { code: string }).code;
}

async function connect(code: string, role: "tv" | "player") {
  const response = await exports.default.fetch(`${ORIGIN}/api/rooms/${code}/ws?role=${role}`, {
    headers: { Upgrade: "websocket" },
  });
  expect(response.status).toBe(101);
  return new Device(response.webSocket!);
}

async function join(code: string, name: string) {
  const phone = await connect(code, "player");
  phone.send({ t: "join", name });
  await vi.waitFor(() => expect(phone.view).toBeDefined());
  return phone;
}

const phase = (device: Device, expected: string) =>
  vi.waitFor(() => expect(device.view?.phase).toBe(expected));

async function startedRoom() {
  const code = await createRoom();
  const phones = [await join(code, "Ana"), await join(code, "Bo"), await join(code, "Cy")];
  phones[0]!.send({ t: "start" });
  await Promise.all(phones.map((p) => phase(p, "drawing")));
  return { code, phones };
}

afterEach(() => {
  for (const device of open.splice(0)) if (device.closed === undefined) device.ws.close();
});

describe("HTTP", () => {
  it("creates a room and describes it", async () => {
    const code = await createRoom();
    const response = await exports.default.fetch(`${ORIGIN}/api/rooms/${code}`);
    expect(await response.json()).toEqual({ code, phase: "lobby", players: 0 });
  });

  it("refuses unknown rooms, wrong methods, and other sites", async () => {
    const status = async (path: string, init?: RequestInit) =>
      (await exports.default.fetch(ORIGIN + path, init)).status;
    expect(await status("/api/rooms/ZZZZ")).toBe(404);
    expect(await status("/api/rooms/nope")).toBe(404);
    expect(await status("/api/rooms")).toBe(405);
    expect(await status("/api/rooms/ZZZZ/ws")).toBe(426);
    const headers = { Upgrade: "websocket", Origin: "http://evil.test", Host: "scribluff.test" };
    expect(await status("/api/rooms/ZZZZ/ws", { headers })).toBe(403);
  });

  it("closes sockets for rooms that don't exist", async () => {
    const device = await connect("ZZZZ", "player");
    await vi.waitFor(() => expect(device.closed).toBe(4004));
  });
});

describe("a room", () => {
  it("shows joins on the shared screen and reports bad names", async () => {
    const code = await createRoom();
    const tv = await connect(code, "tv");
    await join(code, "Ana");
    await vi.waitFor(() => expect(tv.view?.players.map((p) => p.name)).toEqual(["Ana"]));
    const copycat = await connect(code, "player");
    copycat.send({ t: "join", name: "ana" });
    await vi.waitFor(() => expect(copycat.error).toBe("name-taken"));
  });

  it("plays a drawing through to the vote", async () => {
    const { code, phones } = await startedRoom();
    const tv = await connect(code, "tv");
    for (const p of phones) {
      p.send({ t: "sketch", turnId: p.view!.you!.turnId!, strokes: LINE, done: true });
    }
    await phase(tv, "titling");
    expect(tv.drawing).toMatchObject({ turnId: tv.view!.turn!.id, strokes: LINE });

    const { id: turnId, artistId } = tv.view!.turn!;
    const guessers = phones.filter((p) => p.id !== artistId);
    guessers.forEach((p, i) => p.send({ t: "title", turnId, text: `fake ${i}` }));
    await phase(tv, "voting");
    await Promise.all(guessers.map((p) => phase(p, "voting")));
    for (const p of guessers) {
      const option = p.view!.options!.find((o) => o.id !== p.view!.you!.ownOptionId)!;
      p.send({ t: "vote", turnId, optionId: option.id });
    }
    await phase(tv, "reveal");
    expect(tv.view!.reveal!.flatMap((o) => o.voters)).toHaveLength(2);
  });

  it("gives a returning phone its place and its unfinished drawing", async () => {
    const { code, phones } = await startedRoom();
    const [phone] = phones;
    const turnId = phone!.view!.you!.turnId!;
    phone!.send({ t: "sketch", turnId, strokes: LINE, done: false });
    const back = await connect(code, "player");
    back.send({ t: "resume", token: phone!.token! });
    await phase(back, "drawing");
    expect(back.id).toBe(phone!.id);
    expect(back.drawing).toMatchObject({ turnId, strokes: LINE });
    await vi.waitFor(() => expect(phone!.closed).toBe(4000));
    expect(back.view!.players.every((p) => p.connected)).toBe(true);
  });

  it("survives a server restart", async () => {
    const { code, phones } = await startedRoom();
    const prompt = phones[0]!.view!.you!.prompt;
    await evictDurableObject(exports.Room.getByName(code), { webSockets: "close" });
    const back = await connect(code, "player");
    back.send({ t: "resume", token: phones[0]!.token! });
    await phase(back, "drawing");
    expect(back.view!.you!.prompt).toBe(prompt);
  });

  it("ignores junk and refuses unknown tokens", async () => {
    const { code, phones } = await startedRoom();
    phones[0]!.ws.send("not json");
    phones[0]!.ws.send(JSON.stringify({ t: "sketch", turnId: "x", strokes: [{ p: ["a"] }] }));
    const stranger = await connect(code, "player");
    stranger.send({ t: "resume", token: "guess" });
    await vi.waitFor(() => expect(stranger.closed).toBe(4001));
    expect(stranger.view).toBeUndefined();
    expect(phones[0]!.closed).toBeUndefined();
  });

  it("deletes itself when it has been empty for two hours", async () => {
    const code = await createRoom();
    const stub = exports.Room.getByName(code);
    expect(await runDurableObjectAlarm(stub)).toBe(true);
    expect(await stub.summary()).not.toBeNull();
    await runInDurableObject(stub, (room) => {
      (room as unknown as { game: { touchedAt: number } }).game.touchedAt -= IDLE_MS;
    });
    expect(await runDurableObjectAlarm(stub)).toBe(true);
    expect(await stub.summary()).toBeNull();
  });
});
