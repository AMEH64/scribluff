import { toDataURL } from "qrcode";
import { useEffect, useState } from "react";
import { MAX_PLAYERS, MIN_PLAYERS } from "../../game/constants.ts";
import type { View } from "../../game/types.ts";
import { PlayerTag } from "../players.tsx";

/** The address phones should use. A laptop opened as localhost needs its wifi address instead. */
function joinOrigin() {
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  if (!local || !__LAN_HOST__) return location.origin;
  return `${location.protocol}//${__LAN_HOST__}${location.port ? `:${location.port}` : ""}`;
}

export function Lobby({ view }: { view: View }) {
  const origin = joinOrigin();
  const [qr, setQr] = useState("");
  useEffect(() => {
    void toDataURL(`${origin}/${view.code}`, { margin: 0, width: 640 }).then(setQr);
  }, [origin, view.code]);

  const lead = view.players.find((p) => p.lead);
  const missing = MIN_PLAYERS - view.players.length;
  const empty = Array.from({ length: MAX_PLAYERS - view.players.length }, (_, i) => i);
  return (
    <div className="lobby">
      <section className="lobby-join">
        <h1 className="logo">Scribluff</h1>
        <p className="lobby-how">
          Scan to join, or go to <strong>{origin.replace(/^https?:\/\//, "")}</strong> and enter
        </p>
        <p className="lobby-code" aria-label={`Room code ${view.code}`}>
          {[...view.code].map((letter, i) => (
            <span key={i}>{letter}</span>
          ))}
        </p>
        <p className="lobby-rules">
          Everyone draws a secret prompt. Then, one drawing at a time, you make up fake titles and
          try to spot the real one.
        </p>
        <p className="lobby-status">
          {missing > 0 || !lead
            ? `Waiting for ${missing} more ${missing === 1 ? "player" : "players"}`
            : `${lead.name} can start the game`}
        </p>
      </section>
      <div className="paper lobby-qr">{qr && <img src={qr} alt="QR code to join this room" />}</div>
      <ul className="seats">
        {view.players.map((p) => (
          <li key={p.id} className="seat">
            <PlayerTag player={p} />
          </li>
        ))}
        {empty.map((i) => (
          <li key={i} className="seat is-empty" />
        ))}
      </ul>
    </div>
  );
}
