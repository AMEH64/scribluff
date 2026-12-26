import { type PointerEvent, useEffect, useRef } from "react";
import { CANVAS, ERASER, PALETTE } from "../game/constants.ts";
import type { Stroke } from "../game/types.ts";

const WIDTHS = [11, 34] as const;
const ERASER_WIDTHS = [40, 90] as const;
/** Skips points closer than this, which keeps drawings small without visible loss. */
const MIN_STEP = 4;

/** What the drawing tools are set to. */
export interface Pen {
  c: number;
  w: 0 | 1;
}

function paint(canvas: HTMLCanvasElement, strokes: Stroke[]) {
  const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)) || CANVAS;
  if (canvas.width !== size) canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!;
  g.setTransform(size / CANVAS, 0, 0, size / CANVAS, 0, 0);
  g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, CANVAS, CANVAS);
  g.lineCap = g.lineJoin = "round";
  for (const { c, w, p } of strokes) {
    const erasing = c === ERASER;
    g.globalCompositeOperation = erasing ? "destination-out" : "source-over";
    g.strokeStyle = erasing ? "#000" : PALETTE[c]!.value;
    g.lineWidth = (erasing ? ERASER_WIDTHS : WIDTHS)[w];
    g.beginPath();
    g.moveTo(p[0]!, p[1]!);
    if (p.length === 2) g.lineTo(p[0]!, p[1]!);
    // Curve through the midpoints so quick strokes look smooth.
    for (let i = 2; i < p.length - 2; i += 2) {
      g.quadraticCurveTo(p[i]!, p[i + 1]!, (p[i]! + p[i + 2]!) / 2, (p[i + 1]! + p[i + 3]!) / 2);
    }
    if (p.length > 2) g.lineTo(p.at(-2)!, p.at(-1)!);
    g.stroke();
  }
}

function usePainted(strokes: Stroke[]) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const draw = () => paint(canvas, strokes);
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [strokes]);
  return ref;
}

export function Sketch({ strokes }: { strokes: Stroke[] }) {
  return <canvas ref={usePainted(strokes)} className="sketch" role="img" aria-label="The drawing" />;
}

export function SketchPad(props: {
  strokes: Stroke[];
  pen: Pen;
  onStroke: (stroke: Stroke) => void;
}) {
  const { strokes, pen, onStroke } = props;
  const ref = usePainted(strokes);
  const active = useRef<{ pointer: number; stroke: Stroke } | null>(null);

  function addPoint(event: { clientX: number; clientY: number }) {
    const box = ref.current!.getBoundingClientRect();
    const scale = (v: number, from: number, span: number) =>
      Math.max(0, Math.min(CANVAS, Math.round(((v - from) / span) * CANVAS)));
    const x = scale(event.clientX, box.left, box.width);
    const y = scale(event.clientY, box.top, box.height);
    const p = active.current!.stroke.p;
    if (p.length && Math.hypot(x - p.at(-2)!, y - p.at(-1)!) < MIN_STEP) return;
    p.push(x, y);
  }

  function down(event: PointerEvent<HTMLCanvasElement>) {
    if (active.current || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    active.current = { pointer: event.pointerId, stroke: { ...pen, p: [] } };
    addPoint(event);
    paint(ref.current!, [...strokes, active.current.stroke]);
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (active.current?.pointer !== event.pointerId) return;
    const steps = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const step of steps.length ? steps : [event]) addPoint(step);
    paint(ref.current!, [...strokes, active.current.stroke]);
  }

  function up(event: PointerEvent<HTMLCanvasElement>) {
    if (active.current?.pointer !== event.pointerId) return;
    const { stroke } = active.current;
    active.current = null;
    onStroke(stroke);
  }

  return (
    <canvas
      ref={ref}
      className="sketch pad"
      aria-label="Drawing area"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    />
  );
}
