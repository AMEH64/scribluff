# Scribluff Constitution

## Core Principles

### I. Nothing to install for players
Anyone with a phone browser and the room code can play. Accounts, app stores, and
per-player setup are not acceptable costs for joining a party game.

### II. The room is the authority
The server owns phases, timers, votes, and scores. Clients send intentions and draw
what they are told. A client must never receive information its player should not
have yet, such as the real title or who wrote a decoy.

### III. Phones will drop, and the game carries on
Screens lock and wifi blips. Every phase must survive a lost connection, a page
refresh, and a server restart, and no single missing player may stall the room.

### IV. Rules are pure and tested
Game rules live in code with no network, storage, or clock access, so each rule can
be tested directly. A rule change comes with a test.

### V. Readable from the sofa
The shared screen is designed for a TV across the room, and the phone for one hand.
Colour is never the only way to tell two players apart.

## Constraints

- The game must run on one laptop on a home network without a Cloudflare account.
- The same code must be deployable to the internet without a rewrite.
- The name, artwork, prompts, and copy are our own. Do not copy Jackbox's assets,
  prompts, or text.

## Workflow

- Features start as a Spec Kit spec in `specs/`. `tasks.md` is the progress record:
  tick a task only when it works, and add tasks for work that is found later.
- `npm run check` (types and tests) passes before a change is merged.

## Governance

This document wins over other project guidance. Change it in a pull request that says
why, and bump the version: major for a removed or reversed principle, minor for a new
one, patch for wording.

**Version**: 1.0.0 | **Ratified**: 2026-12-25 | **Last Amended**: 2026-12-25
