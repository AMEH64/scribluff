import type { PlayerView } from "../game/types.ts";

/** Each seat has a colour that reads on white paper, and a symbol so colour isn't the only cue. */
export const COLOURS = [
  "#e03131",
  "#1c64d9",
  "#d9650a",
  "#8138cf",
  "#d62f8f",
  "#07858f",
  "#2b8a1e",
  "#8a5228",
] as const;

const SYMBOLS = [
  <path d="M12 21C5 15.5 2.5 12 2.5 8.5a4.9 4.9 0 0 1 9.5-1.7 4.9 4.9 0 0 1 9.5 1.700C21.5 12 19 15.5 12 21Z" />,
  <path d="M12 2l9 10-9 10-9-10Z" />,
  <path d="M12 2.5 22 20.5H2Z" />,
  <path d="M12 1.8l3 6.6 7.2.8-5.4 4.8 1.6 7.100L12 17.5l-6.4 3.6 1.6-7.100L1.8 9.2 9 8.400Z" />,
  <circle cx="12" cy="12" r="9.5" />,
  <path d="M13.5 1.5 4 13.5h6l-1.5 9L20 9.5h-7Z" />,
  <path d="M8.5 2.5h7v6h6v7h-6v6h-7v-6h-6v-7h6Z" />,
  <path d="M3.5 3.5h17v17h-17Z" />,
];

/** A poker chip with the player's symbol. */
export function Chip({ slot }: { slot: number }) {
  return (
    <svg className="chip" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="24" fill={COLOURS[slot]} />
      <circle
        cx="24"
        cy="24"
        r="21"
        fill="none"
        stroke="#fff"
        strokeWidth="6"
        strokeDasharray="8.25 8.25"
      />
      <circle cx="24" cy="24" r="16.5" fill="#fff" />
      <g transform="translate(13.2 13.2) scale(.9)" fill={COLOURS[slot]}>
        {SYMBOLS[slot]}
      </g>
    </svg>
  );
}

export function PlayerTag({ player, note }: { player: PlayerView; note?: string }) {
  return (
    <span className={player.connected ? "tag" : "tag is-away"}>
      <Chip slot={player.slot} />
      <span className="tag-name">{player.name}</span>
      {note && <span className="tag-note">{note}</span>}
    </span>
  );
}

export function byId(players: PlayerView[], id: string | undefined) {
  return players.find((p) => p.id === id);
}

export function ranked(players: PlayerView[]) {
  return [...players].sort((a, b) => b.score - a.score);
}

/** "Ana", "Ana and Bo", or "Ana, Bo, and Cy". */
export function nameList(names: string[]) {
  return new Intl.ListFormat("en").format(names);
}

export function winnerLine(winners: PlayerView[]) {
  if (winners.length === 1) return `${winners[0]!.name} wins!`;
  return `${nameList(winners.map((p) => p.name))} tie!`;
}

export function points(n: number) {
  return n.toLocaleString("en");
}
