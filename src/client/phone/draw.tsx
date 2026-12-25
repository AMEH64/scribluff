import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_DRAWING_CHARS } from "../../game/constants.ts";
import type { PlayerView, Stroke, View } from "../../game/types.ts";
import type { RoomConnection } from "../net.ts";
import { penColours, SketchPad } from "../sketch.tsx";

const SAVE_AFTER_MS = 400;

export function Draw({ room, view, me }: { room: RoomConnection; view: View; me: PlayerView }) {
  const { send, online } = room;
  const turnId = view.you!.turnId!;
  // After a reload the server sends back what was drawn so far.
  const [strokes, setStrokes] = useState<Stroke[]>(() =>
    room.drawing?.turnId === turnId ? room.drawing.strokes : [],
  );
  const [pen, setPen] = useState<{ c: 0 | 1; w: 0 | 1 }>({ c: 0, w: 0 });
  const saved = useRef(strokes);

  const save = useCallback(
    (done: boolean) => {
      saved.current = strokes;
      send({ t: "sketch", turnId, strokes, done });
    },
    [send, strokes, turnId],
  );

  // Save shortly after each stroke, and again after reconnecting.
  useEffect(() => {
    if (!online) {
      saved.current = [];
      return;
    }
    if (saved.current === strokes) return;
    const timer = setTimeout(() => save(false), SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [online, save, strokes]);

  function add(stroke: Stroke) {
    const next = [...strokes, stroke];
    if (JSON.stringify(next).length < MAX_DRAWING_CHARS) setStrokes(next);
    else setStrokes([...strokes]);
  }

  const colours = penColours(me.slot);
  return (
    <div className="draw">
      <div>
        <p className="draw-hint">Draw this. Only you can see it.</p>
        <h1 className="draw-prompt">{view.you!.prompt}</h1>
      </div>
      <div className="paper">
        <SketchPad strokes={strokes} slot={me.slot} pen={pen} onStroke={add} />
      </div>
      <div className="tools">
        {([0, 1] as const).flatMap((c) =>
          ([0, 1] as const).map((w) => (
            <button
              key={`${c}${w}`}
              className="pen"
              aria-pressed={pen.c === c && pen.w === w}
              aria-label={`${w ? "Thick" : "Thin"} ${c ? "colour" : "black"} pen`}
              onClick={() => setPen({ c, w })}
            >
              <span style={{ background: colours[c], height: w ? 14 : 5 }} />
            </button>
          )),
        )}
        <button className="tool" disabled={!strokes.length} onClick={() => setStrokes(strokes.slice(0, -1))}>
          Undo
        </button>
        <button className="tool" disabled={!strokes.length} onClick={() => setStrokes([])}>
          Clear
        </button>
      </div>
      <button className="button" disabled={!online || !strokes.length} onClick={() => save(true)}>
        Done
      </button>
    </div>
  );
}
