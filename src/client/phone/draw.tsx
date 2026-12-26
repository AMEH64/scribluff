import { useCallback, useEffect, useRef, useState } from "react";
import { ERASER, MAX_DRAWING_CHARS, PALETTE } from "../../game/constants.ts";
import type { Stroke, View } from "../../game/types.ts";
import type { RoomConnection } from "../net.ts";
import { type Pen, SketchPad } from "../sketch.tsx";

const SAVE_AFTER_MS = 400;

export function Draw({ room, view }: { room: RoomConnection; view: View }) {
  const { send, online } = room;
  const turnId = view.you!.turnId!;
  // After a reload the server sends back what was drawn so far.
  const [strokes, setStrokes] = useState<Stroke[]>(() =>
    room.drawing?.turnId === turnId ? room.drawing.strokes : [],
  );
  const [pen, setPen] = useState<Pen>({ c: 0, w: 0 });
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

  const inked = strokes.some((s) => s.c !== ERASER);
  return (
    <div className="draw">
      <div>
        <p className="draw-hint">Draw this. Only you can see it.</p>
        <h1 className="draw-prompt">{view.you!.prompt}</h1>
      </div>
      <div className="paper">
        <SketchPad strokes={strokes} pen={pen} onStroke={add} />
      </div>
      <div className="palette" role="group" aria-label="Colour">
        {PALETTE.map(({ name, value }, c) => (
          <button
            key={name}
            className="swatch"
            aria-pressed={pen.c === c}
            aria-label={name}
            style={{ background: value }}
            onClick={() => setPen({ ...pen, c })}
          />
        ))}
      </div>
      <div className="tools">
        {([0, 1] as const).map((w) => (
          <button
            key={w}
            className="tool"
            aria-pressed={pen.w === w}
            aria-label={w ? "Thick" : "Thin"}
            onClick={() => setPen({ ...pen, w })}
          >
            <span className="line" style={{ height: w ? 14 : 4 }} />
          </button>
        ))}
        <button
          className="tool"
          aria-pressed={pen.c === ERASER}
          onClick={() => setPen({ ...pen, c: pen.c === ERASER ? 0 : ERASER })}
        >
          Eraser
        </button>
        <button className="tool" disabled={!strokes.length} onClick={() => setStrokes(strokes.slice(0, -1))}>
          Undo
        </button>
        <button className="tool" disabled={!strokes.length} onClick={() => setStrokes([])}>
          Clear
        </button>
      </div>
      <button className="button" disabled={!online || !inked} onClick={() => save(true)}>
        Done
      </button>
    </div>
  );
}
