# Tasks: Scribluff party game

**Input**: Design documents from `/specs/001-party-game/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

A task is ticked only when it works. `[P]` tasks can be done in parallel.

## Phase 1: Setup

- [x] T001 Set up Spec Kit, the constitution, and this feature's documents in `.specify/` and `specs/001-party-game/`
- [x] T002 Create the Vite, React, and Worker project in `package.json`, `vite.config.ts`, `cloudflare.config.ts`, and `tsconfig.json`
- [x] T003 [P] Set up tests in the Workers runtime in `vitest.config.ts`

## Phase 2: Foundation

- [x] T004 Define shared types and limits per data-model.md `GameState`, `Player`, `Turn`, and `Drawing` in `src/game/types.ts` and `src/game/constants.ts`
- [x] T005 [P] Check incoming messages per data-model.md `Drawing` in `src/game/messages.ts`
- [x] T006 Add HTTP routes and room codes (data-model.md `GameState.code`) in `src/worker/index.ts`
- [x] T007 Build the room with storage, sockets, and alarms in `src/worker/room.ts`
- [x] T008 Connect devices and reconnect them in `src/client/net.ts`

## Phase 3: User Story 1 - Play a full game together (P1) 🎯 MVP

**Independent test**: Three people play one round and see a winner.

- [x] T009 [US1] Test the rules in `test/engine.test.ts`
- [x] T010 [US1] Write the phases, voting, and scoring per data-model.md `Turn.decoys`, `Turn.options`, and `Turn.votes` in `src/game/engine.ts`
- [x] T011 [P] [US1] Write the prompts in `src/game/prompts.ts`
- [x] T012 [P] [US1] Draw and show sketches in `src/client/sketch.tsx`
- [x] T013 [US1] Build the phone's drawing, title, and vote screens in `src/client/phone/`
- [x] T014 [US1] Build the shared screen's phases in `src/client/tv/tv.tsx`
- [x] T015 [US1] Build the reveal in `src/client/tv/reveal.tsx`

## Phase 4: User Story 2 - Join from a phone in seconds (P1)

**Independent test**: Scan the code on a phone and appear on the shared screen.

- [x] T016 [US2] Test joining and its errors, per data-model.md `Player.name` and `Player.slot`, in `test/engine.test.ts` and `test/room.test.ts`
- [x] T017 [US2] Build the home page in `src/client/home.tsx` and name entry in `src/client/phone/phone.tsx`
- [x] T018 [US2] Build the lobby and QR code in `src/client/tv/lobby.tsx`
- [x] T019 [US2] Put the laptop's wifi address in the QR code in `vite.config.ts`

## Phase 5: User Story 3 - Watch on the TV (P2)

**Independent test**: Refresh the shared screen mid-game and see the same moment.

- [x] T020 [US3] Scale the shared screen to any size in `src/client/styles.css`
- [x] T021 [US3] Test that no view gives away the real title in `test/engine.test.ts`
- [x] T022 [US3] Refresh the shared screen during a vote in `e2e/play.mjs`

## Phase 6: User Story 4 - Survive a dropped phone (P2)

**Independent test**: Reload a phone while drawing and finish the same drawing.

- [x] T023 [US4] Test returning, dropping out, and restarts, per data-model.md `Player.token` and `Player.disconnectedAt`, in `test/engine.test.ts` and `test/room.test.ts`
- [x] T024 [US4] Save drawings as they are made in `src/client/phone/draw.tsx`
- [x] T025 [US4] Pass the lead on in `src/game/engine.ts`

## Phase 7: Polish

- [x] T026 Play a whole game in real browsers in `e2e/play.mjs`
- [x] T027 [P] Write `README.md`
- [x] T034 Explain that everyone draws at once (FR-014, found by playing) in `src/client/tv/` and `src/client/phone/`
- [x] T035 Add prompt levels per data-model.md `GameState.level` (FR-015, found by playing) in `src/game/prompts.ts` and `src/client/phone/phone.tsx`
- [x] T036 Let players pick from nine colours and erase, per data-model.md `Drawing` (found by playing) in `src/client/phone/draw.tsx` and `src/client/sketch.tsx`
- [x] T037 Score players who type the real title per data-model.md `Turn.spotted`, and say why points were won (found by playing) in `src/game/engine.ts` and `src/client/phone/phone.tsx`
- [x] T038 Drop "a" and "an" from the start of prompts and titles (found by playing) in `src/game/prompts.ts` and `src/game/engine.ts`
- [x] T039 Replace the combined medium prompts with ones written individually (found by playing) in `src/game/prompts.ts`
- [ ] T028 Play with real phones and a TV, and check SC-001, SC-004, and SC-005 in spec.md

## Later, each as its own spec

- [ ] T029 Deploy to Cloudflare so people can play from anywhere, with limits on room creation
- [ ] T030 Add a built-in Cast button (needs T029 and Google registration)
- [ ] T031 Add sound and music on the shared screen
- [ ] T032 Let groups write their own prompts
- [ ] T033 Show a gallery of everyone's drawings at the end

## Dependencies

Setup, then Foundation, then the user stories in order. US3 and US4 build on US1's
screens but can be done in either order.
