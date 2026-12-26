import { DurableObject } from "cloudflare:workers";
import { ERASER, IDLE_MS, MAX_DRAWING_CHARS } from "../game/constants.ts";
import * as engine from "../game/engine.ts";
import { parseClientMessage } from "../game/messages.ts";
import {
  CLOSE_NO_ROOM,
  CLOSE_REMOVED,
  CLOSE_REPLACED,
  type ClientMessage,
  type GameState,
  type ServerMessage,
  type Stroke,
} from "../game/types.ts";

/** Kept with each socket so it survives hibernation. Shared screens have no player. */
interface Attachment {
  role: "tv" | "player";
  playerId?: string;
}

const MAX_SOCKETS = 40;
const MAX_MESSAGE_CHARS = MAX_DRAWING_CHARS + 1_000;

/** One game room. It wraps the rules with storage, sockets, and a timer. */
export class Room extends DurableObject {
  private game: GameState | undefined;

  constructor(ctx: DurableObjectState, env: Cloudflare.Env) {
    super(ctx, env);
    const saved = ctx.storage.kv.get<GameState>("game");
    // Fill in what older versions of the game didn't save.
    this.game = saved && {
      ...saved,
      level: saved.level ?? "medium",
      turns: saved.turns.map((t) => ({ ...t, spotted: t.spotted ?? [] })),
    };
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  /** Returns false if the code is already in use. */
  async create(code: string): Promise<boolean> {
    if (this.game) return false;
    this.game = engine.createGame(code, Date.now());
    await this.commit();
    return true;
  }

  summary() {
    const g = this.game;
    return g ? { code: g.code, phase: g.phase, players: g.players.length } : null;
  }

  override async fetch(request: Request): Promise<Response> {
    const role = new URL(request.url).searchParams.get("role") === "tv" ? "tv" : "player";
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role } satisfies Attachment);
    if (!this.game) {
      server.close(CLOSE_NO_ROOM, "No such room");
    } else if (this.ctx.getWebSockets().length > MAX_SOCKETS) {
      server.close(1013, "Too many devices");
    } else if (role === "tv") {
      this.greet(server);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const g = this.game;
    if (!g) return ws.close(CLOSE_NO_ROOM, "No such room");
    if (typeof raw !== "string" || raw.length > MAX_MESSAGE_CHARS) return;
    const message = parseClientMessage(raw);
    const { role, playerId } = attachment(ws);
    if (!message || role === "tv") return;
    const showing = engine.currentTurn(g)?.id;
    try {
      if (message.t === "join" || message.t === "resume") {
        if (!playerId) this.identify(ws, message);
      } else if (playerId) {
        this.act(playerId, message);
      }
    } catch (error) {
      if (!(error instanceof engine.RuleError)) throw error;
      send(ws, { t: "error", code: error.code, message: error.message });
      return;
    }
    // Saved progress on a drawing changes nothing that anyone else can see.
    if (message.t === "sketch" && !message.done) return;
    await this.commit(showing);
  }

  override async webSocketClose(ws: WebSocket) {
    await this.dropped(ws);
  }

  override async webSocketError(ws: WebSocket) {
    await this.dropped(ws);
  }

  override async alarm() {
    if (!this.game) return;
    if (this.isAbandoned()) {
      this.game = undefined;
      await this.ctx.storage.deleteAll();
      return;
    }
    await this.commit(engine.currentTurn(this.game)?.id, false);
  }

  private identify(ws: WebSocket, message: Extract<ClientMessage, { t: "join" | "resume" }>) {
    const g = this.game!;
    const player =
      message.t === "join"
        ? engine.join(g, message.name, crypto.randomUUID(), crypto.randomUUID())
        : g.players.find((p) => p.token === message.token);
    if (!player) return ws.close(CLOSE_REMOVED, "Not in this room");
    for (const other of this.socketsOf(player.id)) {
      other.serializeAttachment({ role: "player" } satisfies Attachment);
      other.close(CLOSE_REPLACED, "Opened somewhere else");
    }
    ws.serializeAttachment({ role: "player", playerId: player.id } satisfies Attachment);
    engine.setConnected(g, player.id, true, Date.now());
    send(ws, { t: "welcome", token: player.token, playerId: player.id });
    this.greet(ws, player.id);
  }

  private act(playerId: string, m: Exclude<ClientMessage, { t: "join" | "resume" }>) {
    const g = this.game!;
    const now = Date.now();
    switch (m.t) {
      case "settings":
        return engine.setSettings(g, playerId, m, now);
      case "kick":
        if (engine.kick(g, playerId, m.playerId, now)) {
          for (const ws of this.socketsOf(m.playerId)) {
            ws.serializeAttachment({ role: "player" } satisfies Attachment);
            ws.close(CLOSE_REMOVED, "Removed from the room");
          }
        }
        return;
      case "start":
        return engine.start(g, playerId, now, Math.random);
      case "again":
        return engine.again(g, playerId, now);
      case "title":
        return engine.submitTitle(g, playerId, m.turnId, m.text);
      case "vote":
        return engine.vote(g, playerId, m.turnId, m.optionId);
      case "sketch": {
        const drawing = JSON.stringify(m.strokes);
        if (drawing.length > MAX_DRAWING_CHARS) return;
        const inked = m.strokes.some((s) => s.c !== ERASER);
        if (engine.sketch(g, playerId, m.turnId, inked, m.done)) {
          this.ctx.storage.kv.put(drawingKey(m.turnId), drawing);
          this.ctx.storage.kv.put("game", g);
        }
      }
    }
  }

  /** Applies any phase change, saves, tells every device, and sets the next alarm. */
  private async commit(showingBefore?: string, touch = true) {
    const g = this.game!;
    const now = Date.now();
    const roundBefore = g.round;
    engine.tick(g, now, Math.random);
    if (touch) g.touchedAt = now;
    if (g.round !== roundBefore) this.forgetOldDrawings();
    this.ctx.storage.kv.put("game", g);

    const showing = engine.currentTurn(g)?.id;
    const drawing = showing && showing !== showingBefore ? this.drawing(showing) : null;
    for (const ws of this.ctx.getWebSockets()) {
      const { role, playerId } = attachment(ws);
      if (role === "player" && !playerId) continue;
      if (drawing) send(ws, drawing);
      send(ws, { t: "view", view: engine.viewFor(g, now, playerId) });
    }
    await this.ctx.storage.setAlarm(engine.nextWake(g, now) ?? now + IDLE_MS);
  }

  /** Brings a device that just connected up to date. */
  private greet(ws: WebSocket, playerId?: string) {
    const g = this.game!;
    const own =
      g.phase === "drawing" ? g.turns.find((t) => t.artistId === playerId && t.inked) : undefined;
    const turnId = engine.currentTurn(g)?.id ?? own?.id;
    if (turnId) send(ws, this.drawing(turnId));
    send(ws, { t: "view", view: engine.viewFor(g, Date.now(), playerId) });
  }

  private async dropped(ws: WebSocket) {
    const { playerId } = attachment(ws);
    if (!this.game || !playerId) return;
    if (this.socketsOf(playerId).some((other) => other !== ws)) return;
    engine.setConnected(this.game, playerId, false, Date.now());
    await this.commit(engine.currentTurn(this.game)?.id);
  }

  private isAbandoned() {
    const open = this.ctx.getWebSockets().some((ws) => ws.readyState === WebSocket.OPEN);
    return !open && this.game!.deadline === null && Date.now() - this.game!.touchedAt >= IDLE_MS;
  }

  private drawing(turnId: string): ServerMessage {
    const saved = this.ctx.storage.kv.get<string>(drawingKey(turnId));
    return { t: "drawing", turnId, strokes: saved ? (JSON.parse(saved) as Stroke[]) : [] };
  }

  private forgetOldDrawings() {
    const current = new Set(this.game!.turns.map((t) => drawingKey(t.id)));
    for (const [key] of [...this.ctx.storage.kv.list({ prefix: "drawing:" })]) {
      if (!current.has(key)) this.ctx.storage.kv.delete(key);
    }
  }

  private socketsOf(playerId: string) {
    return this.ctx.getWebSockets().filter((ws) => attachment(ws).playerId === playerId);
  }
}

function drawingKey(turnId: string) {
  return `drawing:${turnId}`;
}

function attachment(ws: WebSocket): Attachment {
  return (ws.deserializeAttachment() as Attachment | null) ?? { role: "player" };
}

function send(ws: WebSocket, message: ServerMessage) {
  // A socket can close between listing it and writing to it. Its close event does the cleanup.
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
}
