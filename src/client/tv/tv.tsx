import type { ReactNode } from "react";
import type { View } from "../../game/types.ts";
import { Countdown } from "../countdown.tsx";
import { type RoomConnection, useRoom } from "../net.ts";
import { byId, Chip, PlayerTag, points, ranked, winnerLine } from "../players.tsx";
import { Sketch } from "../sketch.tsx";
import { Lobby } from "./lobby.tsx";
import { Reveal } from "./reveal.tsx";

export function Tv({ code }: { code: string }) {
  const room = useRoom(code, "tv");
  if (room.ended) {
    return (
      <main className="tv tv-message">
        <h1>This room has closed</h1>
        <a className="button" href="/">
          Start a new game
        </a>
      </main>
    );
  }
  if (!room.view) return <main className="tv" />;
  return (
    <main className="tv">
      <Stage room={room} view={room.view} />
      {!room.online && <p className="tv-offline">Reconnecting</p>}
    </main>
  );
}

function Stage({ room, view }: { room: RoomConnection; view: View }) {
  const artist = byId(view.players, view.turn?.artistId)?.name;
  switch (view.phase) {
    case "lobby":
      return <Lobby view={view} />;
    case "drawing":
      return (
        <Frame view={view} room={room} title="Everyone draws at once">
          <p className="tv-explain">
            Your phone has a prompt only you can see. Next, the drawings come up here one at a
            time, and everyone else makes up fake titles for them.
          </p>
          <div className="hands" data-few={view.players.length <= 5 || undefined}>
            {view.players.map((p) => (
              <div key={p.id} className={p.done ? "hand is-done" : "hand"}>
                <div className="hand-card">{p.done ? <Scribble /> : <span className="pencil" />}</div>
                <PlayerTag player={p} />
              </div>
            ))}
          </div>
        </Frame>
      );
    case "titling":
      return (
        <Frame view={view} room={room} title="What on earth is this?">
          <Table room={room} view={view}>
            <p className="tv-prompt">
              {artist} knows the real title. Everyone else, write a fake one on your phone that
              could fool people.
            </p>
            <Waiting view={view} verb="writing" />
          </Table>
        </Frame>
      );
    case "voting":
      return (
        <Frame view={view} room={room} title="Which title is real?">
          <Table room={room} view={view}>
            <ul className="cards" data-count={view.options!.length}>
              {view.options!.map((o) => (
                <li key={o.id} className="card">
                  <span className="card-text">{o.text}</span>
                </li>
              ))}
            </ul>
            <Waiting view={view} verb="choosing" compact />
          </Table>
        </Frame>
      );
    case "reveal":
      return (
        <Frame view={view} title="Who fell for it?">
          <Table room={room} view={view}>
            <Reveal view={view} clockOffset={room.clockOffset} />
          </Table>
        </Frame>
      );
    case "scores":
      return (
        <Frame view={view} title="Scores">
          <Table room={room} view={view}>
            <Standings view={view} />
          </Table>
        </Frame>
      );
    case "final":
      return <Final view={view} />;
  }
}

function Frame(props: {
  view: View;
  room?: RoomConnection;
  title: string;
  children: ReactNode;
}) {
  const { view, room, title, children } = props;
  return (
    <div className="frame">
      <header className="frame-top">
        <h1>{title}</h1>
        {room && <Countdown view={view} clockOffset={room.clockOffset} />}
      </header>
      {children}
      <footer className="frame-foot">
        <span>Room {view.code}</span>
        {view.rounds > 1 && (
          <span>
            Round {view.round} of {view.rounds}
          </span>
        )}
        {view.turn && (
          <span>
            Drawing {view.turn.index + 1} of {view.turn.total}
          </span>
        )}
      </footer>
    </div>
  );
}

function Table({ room, view, children }: { room: RoomConnection; view: View; children: ReactNode }) {
  const artist = byId(view.players, view.turn?.artistId);
  const strokes = room.drawing?.turnId === view.turn?.id ? room.drawing!.strokes : [];
  return (
    <div className="table">
      <figure className="paper tv-paper">
        <Sketch strokes={strokes} slot={artist?.slot ?? 0} />
        <figcaption>{artist && <PlayerTag player={artist} note="drew this" />}</figcaption>
      </figure>
      <div className="table-side">{children}</div>
    </div>
  );
}

/** `compact` leaves names off, which keeps to one line when titles need the space. */
function Waiting(props: { view: View; verb: string; compact?: boolean }) {
  const { view, verb, compact } = props;
  const busy = view.players.filter((p) => !p.done);
  return (
    <div className="waiting">
      {busy.length > 0 && <span>Still {verb}</span>}
      {busy.map((p) =>
        compact ? <Chip key={p.id} slot={p.slot} /> : <PlayerTag key={p.id} player={p} />,
      )}
    </div>
  );
}

function Standings({ view }: { view: View }) {
  const top = Math.max(1, ...view.players.map((p) => p.score));
  return (
    <ol className="standings">
      {ranked(view.players).map((p) => (
        <li key={p.id}>
          <PlayerTag player={p} />
          <span className="bar">
            <span style={{ width: `${(p.score / top) * 100}%` }} />
          </span>
          <span className="delta">{view.deltas?.[p.id] ? `+${points(view.deltas[p.id]!)}` : ""}</span>
          <span className="score">{points(p.score)}</span>
        </li>
      ))}
    </ol>
  );
}

function Final({ view }: { view: View }) {
  const order = ranked(view.players);
  const winners = order.filter((p) => p.score === order[0]?.score);
  const lead = view.players.find((p) => p.lead);
  return (
    <div className="final">
      <div className="winner">
        <div className="winner-chips">
          {winners.map((p) => (
            <Chip key={p.id} slot={p.slot} />
          ))}
        </div>
        <h1>{winnerLine(winners)}</h1>
        {lead && <p>{lead.name} can start another game from their phone.</p>}
      </div>
      <Standings view={view} />
    </div>
  );
}

function Scribble() {
  return (
    <svg viewBox="0 0 60 80" aria-hidden="true">
      <path d="M12 52c6-30 14-36 17-28s-11 27-4 27 9-24 17-22-3 18 8 15" />
    </svg>
  );
}
