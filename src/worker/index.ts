import { exports } from "cloudflare:workers";
import { CODE_LETTERS } from "../game/constants.ts";

export { Room } from "./room.ts";

const ROOM_PATH = new RegExp(`^/api/rooms/([${CODE_LETTERS}]{4})(/ws)?$`);

export default {
  async fetch(request): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/rooms") {
      if (request.method !== "POST") return problem(405, "Use POST to create a room");
      return createRoom();
    }

    const match = ROOM_PATH.exec(pathname);
    if (!match) return problem(404, "Not found");
    const room = exports.Room.getByName(match[1]!);

    if (match[2]) {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return problem(426, "Expected a WebSocket");
      }
      // Browsers let any site open a WebSocket, so only accept our own pages.
      const origin = request.headers.get("Origin");
      if (origin && URL.parse(origin)?.host !== request.headers.get("Host")) {
        return problem(403, "Wrong origin");
      }
      return room.fetch(request);
    }

    const summary = await room.summary();
    return summary ? Response.json(summary) : problem(404, "No such room");
  },
} satisfies ExportedHandler;

async function createRoom(): Promise<Response> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = randomCode();
    if (await exports.Room.getByName(code).create(code)) {
      return Response.json({ code }, { status: 201 });
    }
  }
  return problem(503, "No free room codes. Try again.");
}

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint32Array(4));
  return Array.from(bytes, (n) => CODE_LETTERS[n % CODE_LETTERS.length]).join("");
}

function problem(status: number, message: string) {
  return Response.json({ error: message }, { status });
}
