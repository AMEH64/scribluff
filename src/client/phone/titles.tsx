import { type ReactNode, type SubmitEvent, useEffect, useRef, useState } from "react";
import { MAX_TITLE } from "../../game/constants.ts";
import type { View } from "../../game/types.ts";
import type { RoomConnection } from "../net.ts";

interface Props {
  room: RoomConnection;
  view: View;
  children: ReactNode;
}

export function WriteTitle({ room, view, children }: Props) {
  const { send, clearError, clockOffset } = room;
  const [text, setText] = useState("");
  const latest = useRef(text);
  latest.current = text;
  const turnId = view.turn!.id;
  const deadline = view.deadline!;

  // Half a bluff beats none, so send whatever is typed when time runs out.
  useEffect(() => {
    const timer = setTimeout(
      () => {
        if (latest.current.trim()) send({ t: "title", turnId, text: latest.current });
      },
      Math.max(0, deadline - (Date.now() + clockOffset)),
    );
    return () => clearTimeout(timer);
  }, [clockOffset, deadline, send, turnId]);

  useEffect(() => clearError, [clearError]);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    send({ t: "title", turnId, text });
  }

  return (
    <form className="phone-task" onSubmit={submit}>
      {children}
      <label htmlFor="title">Make up a title for this drawing</label>
      <input
        id="title"
        className="text-input is-hand"
        value={text}
        maxLength={MAX_TITLE}
        onChange={(e) => {
          setText(e.target.value);
          clearError();
        }}
        autoComplete="off"
        autoCapitalize="none"
        enterKeyHint="send"
        aria-describedby="title-problem"
      />
      <p id="title-problem" className="problem" role="alert">
        {room.error}
      </p>
      <button className="button" disabled={!room.online || !text.trim()}>
        Send bluff
      </button>
    </form>
  );
}

export function ChooseTitle({ room, view, children }: Props) {
  const turnId = view.turn!.id;
  return (
    <div className="phone-task">
      {children}
      <h1 className="phone-ask">Which title is real?</h1>
      <ul className="phone-cards">
        {view.options!.map((o) => {
          const own = o.id === view.you!.ownOptionId;
          return (
            <li key={o.id}>
              <button
                className="card"
                disabled={own || !room.online}
                onClick={() => room.send({ t: "vote", turnId, optionId: o.id })}
              >
                <span className="card-text">{o.text}</span>
                {own && <span className="verdict">Yours</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
