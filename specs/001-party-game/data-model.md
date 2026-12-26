# Data model: Scribluff party game

The types are in `src/game/types.ts`. A room stores one `GameState` document, and its
drawings in a separate table because they are much larger and change on their own.

## GameState

| Field | Notes |
|-------|-------|
| `code` | Four letters from `BCDFGHJKLMNPQRSTVWXZ` |
| `phase` | See the transitions below |
| `deadline` | When the phase ends, or null in `lobby` and `final` |
| `rounds`, `round` | 1 or 2 rounds; `round` counts from 1 |
| `level` | `easy`, `medium`, or `hard`; `medium` for a new room |
| `players` | 0 to 8, in join order |
| `turns` | This round's drawings, in the order they will be shown |
| `turnIndex` | The drawing on show |
| `usedPrompts` | Prompts this room has seen |

## Player

| Field | Rule |
|-------|------|
| `name` | 1 to 12 characters after trimming, unique ignoring case |
| `token` | Secret; only its own device sees it |
| `slot` | 0 to 7, unique; gives the colour and symbol |
| `score` | Starts at 0 for each game |
| `disconnectedAt` | Null while connected |

## Turn

| Field | Rule |
|-------|------|
| `artistId`, `prompt` | Prompt is unique within the room until the deck runs out |
| `submitted` | The artist pressed Done |
| `inked` | The stored drawing has at least one stroke |
| `decoys` | Player to title; 1 to 45 characters; never equal to the prompt |
| `spotted` | Players who typed the real title; each gets a vote for it |
| `options` | Fixed when voting starts; at least four |
| `votes` | Player to option; never their own option, never the artist |

Titles are compared ignoring case, punctuation, spaces, a plural "s", and a leading "a", "an", or "the".

## Drawing

A list of strokes. Each stroke has a colour (0 to 8, or 9 for the eraser), a width (0 or 1), and a flat list
of x, y whole numbers from 0 to 1000. At most 120,000 characters when serialized.

## Phases

```text
lobby → drawing → titling → voting → reveal → scores ─┬→ titling   (next drawing)
  ↑                                                   ├→ drawing   (next round)
  └────────────────── final ←─────────────────────────┘
```
