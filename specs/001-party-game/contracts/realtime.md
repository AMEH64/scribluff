# Contract: HTTP and realtime messages

The source of truth is `src/game/types.ts`. Unknown or malformed messages are ignored.

## HTTP

| Request | Response |
|---------|----------|
| `POST /api/rooms` | `201 {"code":"WXYZ"}` |
| `GET /api/rooms/:code` | `200 {"code","phase","players"}` or `404` |
| `GET /api/rooms/:code/ws?role=tv` | WebSocket for a shared screen (read only) |
| `GET /api/rooms/:code/ws?role=player` | WebSocket for a phone |

## Phone to server

| Message | When it counts |
|---------|----------------|
| `{t:"join", name}` | Lobby |
| `{t:"resume", token}` | Any time |
| `{t:"settings", rounds, level}` | Lobby, lead player |
| `{t:"kick", playerId}` | Lobby, lead player |
| `{t:"start"}` | Lobby, lead player, three or more players |
| `{t:"sketch", turnId, strokes, done}` | Drawing, own turn. `done:false` saves progress |
| `{t:"title", turnId, text}` | Titling, not the artist |
| `{t:"vote", turnId, optionId}` | Voting, not the artist, not own option |
| `{t:"again"}` | Final, lead player |

The text `ping` is answered with `pong` without waking the room.

## Server to device

| Message | Meaning |
|---------|---------|
| `{t:"welcome", token, playerId}` | Joined or resumed; keep the token |
| `{t:"view", view}` | Everything this device may know now |
| `{t:"drawing", turnId, strokes}` | The drawing on show, or your own saved progress |
| `{t:"error", code, message}` | Shown to the player |

Close code `4000` means a newer tab took over. `4001` means the player was removed or the
token is unknown. `4004` means the room is gone. The client does not reconnect after these.
