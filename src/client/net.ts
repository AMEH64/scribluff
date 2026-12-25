import { useCallback, useEffect, useRef, useState } from "react";
import {
  CLOSE_NO_ROOM,
  CLOSE_REMOVED,
  CLOSE_REPLACED,
  type ClientMessage,
  type ServerMessage,
  type Stroke,
  type View,
} from "../game/types.ts";

export type Ended = "no-room" | "removed" | "replaced";

export interface RoomConnection {
  view: View | null;
  drawing: { turnId: string; strokes: Stroke[] } | null;
  online: boolean;
  ended: Ended | null;
  /** True on a phone once the server says who it is. */
  joined: boolean;
  /** True while a phone that was here before is being let back in. */
  resuming: boolean;
  error: string | null;
  send: (message: ClientMessage) => void;
  clearError: () => void;
  /** Milliseconds to add to this device's clock to match the server's. */
  clockOffset: number;
}

const PING_MS = 5_000;
const SILENT_MS = 12_000;

export function useRoom(code: string, role: "tv" | "player"): RoomConnection {
  const tokenKey = `scribluff:${code}`;
  const [view, setView] = useState<View | null>(null);
  const [drawing, setDrawing] = useState<RoomConnection["drawing"]>(null);
  const [online, setOnline] = useState(false);
  const [ended, setEnded] = useState<Ended | null>(null);
  const [joined, setJoined] = useState(false);
  const [resuming, setResuming] = useState(() => role === "player" && !!recall(tokenKey));
  const [error, setError] = useState<string | null>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const socket = useRef<WebSocket | null>(null);

  useEffect(() => {
    let stopped = false;
    let attempts = 0;
    let lastHeard = Date.now();
    let retry: ReturnType<typeof setTimeout> | undefined;

    function connect() {
      clearTimeout(retry);
      const scheme = location.protocol === "https:" ? "wss" : "ws";
      const ws = new WebSocket(`${scheme}://${location.host}/api/rooms/${code}/ws?role=${role}`);
      socket.current = ws;
      lastHeard = Date.now();

      ws.onopen = () => {
        attempts = 0;
        const token = role === "player" ? recall(tokenKey) : null;
        if (token) ws.send(JSON.stringify({ t: "resume", token } satisfies ClientMessage));
        setOnline(true);
      };
      ws.onmessage = (event) => {
        lastHeard = Date.now();
        if (event.data === "pong") return;
        const message = JSON.parse(event.data as string) as ServerMessage;
        switch (message.t) {
          case "welcome":
            remember(tokenKey, message.token);
            setJoined(true);
            setResuming(false);
            setError(null);
            break;
          case "view":
            setClockOffset(message.view.now - Date.now());
            setView(message.view);
            break;
          case "drawing":
            setDrawing({ turnId: message.turnId, strokes: message.strokes });
            break;
          case "error":
            setError(message.message);
        }
      };
      ws.onclose = (event) => {
        if (socket.current !== ws || stopped) return;
        setOnline(false);
        if (event.code === CLOSE_REPLACED) return setEnded("replaced");
        if (event.code === CLOSE_NO_ROOM) return setEnded("no-room");
        if (event.code === CLOSE_REMOVED) {
          forget(tokenKey);
          setJoined(false);
          setResuming(false);
          return setEnded("removed");
        }
        retry = setTimeout(connect, Math.min(4_000, 300 * 2 ** attempts++));
      };
    }

    // A phone that slept can hold a dead socket that never reports closing.
    function check() {
      const ws = socket.current;
      if (stopped || !ws) return;
      if (ws.readyState === WebSocket.OPEN && Date.now() - lastHeard < SILENT_MS) {
        ws.send("ping");
      } else if (ws.readyState !== WebSocket.CLOSED && Date.now() - lastHeard >= SILENT_MS) {
        socket.current = null;
        ws.close();
        setOnline(false);
        connect();
      }
    }
    function wake() {
      if (document.visibilityState === "visible") check();
    }

    connect();
    const pinger = setInterval(check, PING_MS);
    document.addEventListener("visibilitychange", wake);
    return () => {
      stopped = true;
      clearTimeout(retry);
      clearInterval(pinger);
      document.removeEventListener("visibilitychange", wake);
      socket.current?.close();
    };
  }, [code, role, tokenKey]);

  const send = useCallback((message: ClientMessage) => {
    if (socket.current?.readyState === WebSocket.OPEN) {
      socket.current.send(JSON.stringify(message));
    }
  }, []);
  const clearError = useCallback(() => setError(null), []);

  return { view, drawing, online, ended, joined, resuming, error, send, clearError, clockOffset };
}

/** Server time, refreshed often enough for a countdown. */
export function useServerNow(clockOffset: number, everyMs = 200): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now + clockOffset;
}

export async function createRoom(): Promise<string> {
  const response = await fetch("/api/rooms", { method: "POST" });
  if (!response.ok) throw new Error("Couldn't create a room");
  return ((await response.json()) as { code: string }).code;
}

// Private browsing can refuse storage. The game still works, but a reload loses the player.
function recall(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}
function forget(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {}
}
