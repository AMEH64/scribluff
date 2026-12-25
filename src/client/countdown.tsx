import type { View } from "../game/types.ts";
import { useServerNow } from "./net.ts";

export function Countdown({ view, clockOffset }: { view: View; clockOffset: number }) {
  const now = useServerNow(clockOffset);
  if (view.deadline === null) return null;
  const total = view.deadline - view.phaseStartedAt;
  const left = Math.min(total, Math.max(0, view.deadline - now));
  const seconds = Math.ceil(left / 1000);
  const share = left / total;
  return (
    <span className={seconds <= 10 ? "countdown is-low" : "countdown"} role="timer">
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="19" />
        <circle cx="22" cy="22" r="19" pathLength="1" strokeDasharray={`${share} 1`} />
      </svg>
      <span>{seconds}</span>
    </span>
  );
}
