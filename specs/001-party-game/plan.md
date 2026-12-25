# Implementation Plan: Scribluff party game

**Branch**: `001-party-game` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

One web app serves two kinds of page: a shared screen for the TV and a controller for
phones. Each room is one Cloudflare Durable Object that holds the state, runs the timers,
and talks to every device over WebSockets. The rules are a pure module that the Durable
Object wraps with storage and sockets.

## Technical Context

**Language/Version**: TypeScript 7, Node 22.19+ for tooling

**Primary Dependencies**: React 19, Vite 8, `@cloudflare/vite-plugin`, `cf` CLI, `qrcode`

**Storage**: The Durable Object's own SQLite database, one per room

**Testing**: Vitest inside the Workers runtime (`@cloudflare/vitest-plugin`), and a Playwright script that plays a whole game in real browsers

**Target Platform**: Phone browsers (iOS Safari, Chrome), a desktop or TV browser for the shared screen; Workers runtime locally or on Cloudflare

**Project Type**: Web application, single package

**Performance Goals**: State changes on every screen within 500 ms on home wifi

**Constraints**: Works over plain HTTP on a LAN, so no browser API that needs a secure context may be required

**Scale/Scope**: 8 players per room, many independent rooms

## Constitution Check

| Principle | How the design meets it |
|-----------|-------------------------|
| I. Nothing to install | Browser only; QR code or four letters |
| II. The room is the authority | Each device gets a view built for it; hidden facts are never in it |
| III. Phones will drop | State is stored on every change; device tokens; 15-second grace period |
| IV. Rules are pure | `src/game/engine.ts` takes time and randomness as arguments |
| V. Readable from the sofa | Viewport-scaled TV layout; each player has a colour and a symbol |

No violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-party-game/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/realtime.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── game/        # Pure rules, prompts, shared types
├── worker/      # HTTP routes and the Room Durable Object
└── client/      # React app: home, tv/, phone/
test/            # Engine and room tests
e2e/             # Plays a full game in browsers
```

**Structure Decision**: One package. The client and worker share types from `src/game`,
and a split into packages would add build steps without a benefit at this size.
