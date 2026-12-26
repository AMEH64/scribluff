import { REVEAL_BLUFF_MS, REVEAL_INTRO_MS } from "../../game/constants.ts";
import { revealOrder } from "../../game/engine.ts";
import type { RevealOption, View } from "../../game/types.ts";
import { useServerNow } from "../net.ts";
import { byId, Chip, nameList } from "../players.tsx";

/** How far into a card's turn its author, or the truth, is shown. */
const FLIP_MS = 1_800;

/**
 * Steps through the titles using only the clock, so a screen that opens late or
 * refreshes shows the same moment as every other screen.
 */
export function Reveal({ view, clockOffset }: { view: View; clockOffset: number }) {
  const elapsed = useServerNow(clockOffset, 100) - view.phaseStartedAt - REVEAL_INTRO_MS;
  const options = view.reveal!;
  const order = revealOrder(options);
  const step = Math.min(order.length - 1, Math.floor(elapsed / REVEAL_BLUFF_MS));
  const flipped = step >= 0 && elapsed - step * REVEAL_BLUFF_MS >= FLIP_MS;
  const finished = step === order.length - 1 && flipped;

  return (
    <ul className="cards" data-count={options.length}>
      {options.map((o) => {
        const at = order.indexOf(o);
        const current = step >= 0 && at === step;
        const shown = at >= 0 ? at < step || (current && flipped) : finished;
        const state = [
          "card",
          current && "is-current",
          shown && (o.truth ? "is-truth" : "is-bluff"),
          step >= 0 && !current && !finished && "is-dim",
        ];
        return (
          <li key={o.id} className={state.filter(Boolean).join(" ")}>
            <span className="card-text">{o.text}</span>
            {(current || (at >= 0 && at < step)) && (
              <span className="voters">
                {o.voters.map((id) => {
                  const voter = byId(view.players, id);
                  return voter && <Chip key={id} slot={voter.slot} />;
                })}
              </span>
            )}
            {shown && <span className="verdict">{verdict(o, view)}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function verdict(option: RevealOption, view: View) {
  if (option.truth) return option.voters.length ? "The real title: +1,000 each" : "The real title. Nobody got it!";
  const authors = option.authors.flatMap((id) => byId(view.players, id)?.name ?? []);
  if (authors.length > 3) return `${authors.length} players made this up`;
  return authors.length ? `${nameList(authors)} made this up` : "The game made this up";
}
