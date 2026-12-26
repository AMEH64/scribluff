import { type ReactNode, type SubmitEvent, useState } from "react";
import { MAX_NAME, MIN_PLAYERS } from "../../game/constants.ts";
import type { Level, PlayerView, View } from "../../game/types.ts";
import { Countdown } from "../countdown.tsx";
import { type RoomConnection, useRoom } from "../net.ts";
import { byId, PlayerTag, points, ranked, winnerLine } from "../players.tsx";
import { Sketch } from "../sketch.tsx";
import { Draw } from "./draw.tsx";
import { ChooseTitle, WriteTitle } from "./titles.tsx";

export function Phone({ code }: { code: string }) {
  const room = useRoom(code, "player");
  if (room.ended) return <Ended reason={room.ended} />;
  const me = room.view && byId(room.view.players, room.view.you?.id);
  return (
    <main className="phone">
      {!room.online && (
        <p className="phone-offline" role="status">
          Reconnecting. Your place is safe.
        </p>
      )}
      {room.joined && room.view && me ? (
        <Controller room={room} view={room.view} me={me} />
      ) : (
        !room.resuming && <Join code={code} room={room} />
      )}
    </main>
  );
}

function Ended({ reason }: { reason: NonNullable<RoomConnection["ended"]> }) {
  const text = {
    "no-room": "That room has closed",
    removed: "You're not in this room any more",
    replaced: "You opened the game somewhere else",
  }[reason];
  return (
    <main className="phone phone-centre">
      <h1>{text}</h1>
      {reason === "no-room" ? (
        <a className="button" href="/">
          Enter another code
        </a>
      ) : (
        <button className="button" onClick={() => location.reload()}>
          {reason === "removed" ? "Join again" : "Play here instead"}
        </button>
      )}
    </main>
  );
}

function Join({ code, room }: { code: string; room: RoomConnection }) {
  const [name, setName] = useState("");
  function submit(event: SubmitEvent) {
    event.preventDefault();
    room.send({ t: "join", name });
  }
  return (
    <form className="phone-centre" onSubmit={submit}>
      <h1 className="logo">Scribluff</h1>
      <label htmlFor="name">Your name in room {code}</label>
      <input
        id="name"
        className="text-input"
        value={name}
        maxLength={MAX_NAME}
        onChange={(e) => {
          setName(e.target.value);
          room.clearError();
        }}
        autoComplete="off"
        autoFocus
        aria-describedby="join-problem"
      />
      <button className="button" disabled={!room.online || !name.trim()}>
        Join
      </button>
      <p id="join-problem" className="problem" role="alert">
        {room.error}
      </p>
    </form>
  );
}

function Controller({ room, view, me }: { room: RoomConnection; view: View; me: PlayerView }) {
  const timed = ["drawing", "titling", "voting"].includes(view.phase);
  return (
    <>
      <header className="phone-top">
        <PlayerTag player={me} note={points(me.score)} />
        {timed && <Countdown view={view} clockOffset={room.clockOffset} />}
      </header>
      <Task room={room} view={view} me={me} />
    </>
  );
}

function Task({ room, view, me }: { room: RoomConnection; view: View; me: PlayerView }) {
  const turnId = view.turn?.id;
  switch (view.phase) {
    case "lobby":
      return <Seats room={room} view={view} me={me} />;
    case "drawing":
      if (!view.you!.turnId) return <Rest title="Sit this one out" />;
      if (me.done) return (
          <Rest
            title="Lovely work"
            text="When everyone has finished, you'll guess the drawings one at a time."
          />
        );
      return <Draw key={view.you!.turnId} room={room} view={view} />;
    case "titling":
      if (turnId && view.turn!.artistId === me.id) {
        return (
          <Rest
            title="This one is yours"
            text="The others are making up fake titles for it. Keep a straight face."
          />
        );
      }
      if (me.done) return <Rest title={`“${view.you!.title}”`} text="Your bluff is in." />;
      return (
        <WriteTitle key={turnId} room={room} view={view}>
          <Current room={room} view={view} />
        </WriteTitle>
      );
    case "voting":
      if (view.turn!.artistId === me.id) {
        return <Rest title="They're choosing now" text="Say nothing." />;
      }
      if (me.done) {
        const text = "Waiting for the other votes.";
        return <Rest title={view.you!.spotted ? "You already got it" : "Locked in"} text={text} />;
      }
      return (
        <ChooseTitle room={room} view={view}>
          <Current room={room} view={view} />
        </ChooseTitle>
      );
    case "reveal":
      return <Rest title="Look at the big screen" />;
    case "scores": {
      const won = view.deltas?.[me.id] ?? 0;
      return (
        <Rest title={won ? `+${points(won)}` : "Nothing this time"}>
          {reasons(view, me).map((reason) => (
            <p key={reason}>{reason}</p>
          ))}
          <p>{place(view, me)}</p>
        </Rest>
      );
    }
    case "final": {
      const order = ranked(view.players);
      const winners = order.filter((p) => p.score === order[0]!.score);
      return (
        <Rest title={winnerLine(winners)} text={place(view, me)}>
          {me.lead && (
            <button className="button" onClick={() => room.send({ t: "again" })}>
              Play again
            </button>
          )}
        </Rest>
      );
    }
  }
}

/** Says where this turn's points came from. */
function reasons(view: View, me: PlayerView): string[] {
  const out: string[] = [];
  const people = (n: number) => (n === 1 ? "1 person" : `${n} people`);
  for (const o of view.reveal ?? []) {
    if (o.truth && o.voters.includes(me.id)) out.push("You spotted the real title.");
    if (o.truth && o.voters.length && view.turn?.artistId === me.id) {
      out.push(`${people(o.voters.length)} understood your drawing.`);
    }
    if (o.authors.includes(me.id) && o.voters.length) {
      out.push(`Your fake title fooled ${people(o.voters.length)}.`);
    }
  }
  return out;
}

function place(view: View, me: PlayerView) {
  const position = view.players.filter((p) => p.score > me.score).length + 1;
  return `You're number ${position} of ${view.players.length} with ${points(me.score)} points.`;
}

function Current({ room, view }: { room: RoomConnection; view: View }) {
  if (room.drawing?.turnId !== view.turn?.id) return null;
  return (
    <div className="paper phone-paper">
      <Sketch strokes={room.drawing!.strokes} />
    </div>
  );
}

function Rest(props: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="phone-centre">
      <h1>{props.title}</h1>
      {props.text && <p>{props.text}</p>}
      {props.children}
    </div>
  );
}

function Seats({ room, view, me }: { room: RoomConnection; view: View; me: PlayerView }) {
  const missing = MIN_PLAYERS - view.players.length;
  const lead = view.players.find((p) => p.lead);
  return (
    <div className="phone-lobby">
      <h1>{me.lead ? "You're running this one" : "You're in"}</h1>
      {!me.lead && (
        <>
          <p>Waiting for {lead?.name} to start.</p>
          <ol className="phone-rules">
            <li>Everyone draws a different secret prompt at the same time.</li>
            <li>The drawings come up one by one. You make up a fake title for each.</li>
            <li>Spot the real title, and fool the others with yours.</li>
          </ol>
        </>
      )}
      <ul className="phone-seats">
        {view.players.map((p) => (
          <li key={p.id}>
            <PlayerTag player={p} note={p.connected ? undefined : "away"} />
            {me.lead && p.id !== me.id && (
              <button
                className="link"
                onClick={() => room.send({ t: "kick", playerId: p.id })}
                aria-label={`Remove ${p.name}`}
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      {me.lead && (
        <div className="phone-actions">
          <Choice
            legend="Prompts"
            options={["easy", "medium", "hard"]}
            value={view.level}
            onChange={(level) => room.send({ t: "settings", rounds: view.rounds, level })}
          />
          <p className="choice-hint">{LEVEL_HINTS[view.level]}</p>
          <Choice
            legend="Drawings each"
            options={[1, 2]}
            value={view.rounds}
            onChange={(rounds) => room.send({ t: "settings", rounds, level: view.level })}
          />
          <button className="button" disabled={missing > 0} onClick={() => room.send({ t: "start" })}>
            {missing > 0 ? `Need ${missing} more` : "Start"}
          </button>
        </div>
      )}
    </div>
  );
}

const LEVEL_HINTS: Record<Level, string> = {
  easy: "Plain things, like “snowman”. Quick to draw, but harder to bluff about.",
  medium: "Plain things with a twist, like “penguin in a bathtub”.",
  hard: "Odd ideas, like “the moon asking for a refund”.",
};

function Choice<T extends string | number>(props: {
  legend: string;
  options: T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="choice">
      <legend>{props.legend}</legend>
      {props.options.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={props.legend}
            checked={props.value === option}
            onChange={() => props.onChange(option)}
          />
          <span>{option}</span>
        </label>
      ))}
    </fieldset>
  );
}
