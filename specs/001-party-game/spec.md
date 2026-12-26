# Feature Specification: Scribluff party game

**Feature Branch**: `001-party-game`

**Created**: 2026-12-25

**Status**: Implemented except where `tasks.md` shows open items

**Input**: User description: "A Drawful 2 style game. Unsure how people will join or how state is managed. Local on a single wifi network is fine for now, but it would be nice to cast to a TV."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play a full game together (Priority: P1)

A group in one room draws odd prompts on their phones. For each drawing, everyone
except the artist invents a fake title, then tries to spot the real one among the
fakes. Points go to people who spot the truth, artists whose drawings are understood,
and bluffers who fool others.

**Why this priority**: This is the game. Nothing else matters without it.

**Independent Test**: Three people join a room, play one round, and see a winner.

**Acceptance Scenarios**:

1. **Given** a lobby with three players, **When** the lead player starts the game, **Then** each player privately receives a different prompt to draw.
2. **Given** a drawing is on the shared screen, **When** a player other than the artist submits a fake title, **Then** it is mixed with the real title and shown in a random order without authors.
3. **Given** a fake title that matches the real one, **When** it is submitted, **Then** the player earns the points for spotting it, and is asked for a fake title to fool the others.
4. **Given** everyone has voted, **When** the reveal plays, **Then** each picked fake shows who it fooled and who wrote it, and the real title comes last.
5. **Given** every drawing in every round has been shown, **When** the last scores finish, **Then** the winner is shown and the group can play again.

---

### User Story 2 - Join from a phone in seconds (Priority: P1)

The shared screen shows a QR code and a short room code. A player scans it, types a
name, and is in.

**Why this priority**: A party game dies in the lobby if joining is hard.

**Independent Test**: Scan the code on a phone on the same wifi and appear on the shared screen.

**Acceptance Scenarios**:

1. **Given** a lobby on the shared screen, **When** a player scans the code and enters a name, **Then** their name appears on the shared screen.
2. **Given** a name already in use, a full room, or a game under way, **When** someone tries to join, **Then** they are told why they can't.

---

### User Story 3 - Watch on the TV (Priority: P2)

The host opens the shared screen on a laptop and casts or mirrors it to a TV, or opens
it in the TV's own browser. Any number of screens can show the same room.

**Why this priority**: It makes the game feel right, though a laptop screen will do.

**Independent Test**: Open the shared screen at TV size, refresh it mid-game, and see the same moment of the game.

**Acceptance Scenarios**:

1. **Given** a game in progress, **When** the shared screen is refreshed or opened on a second device, **Then** it shows the current phase, drawing, and remaining time.
2. **Given** a shared screen, **When** a drawing's options are shown before the reveal, **Then** nothing on that screen or sent to it gives away the real title.

---

### User Story 4 - Survive a dropped phone (Priority: P2)

A phone locks, loses wifi, or refreshes. When it comes back, the player is still in the
game with their score and their unfinished drawing.

**Why this priority**: With eight phones in a room this happens in every game.

**Independent Test**: Reload a phone while drawing and finish the same drawing.

**Acceptance Scenarios**:

1. **Given** a half-finished drawing, **When** the phone reloads, **Then** the drawing so far is still there.
2. **Given** a player who has been gone for 15 seconds, **When** everyone else has finished, **Then** the game moves on without them.
3. **Given** the lead player leaves, **When** 15 seconds pass, **Then** another connected player gets the start controls.

---

### Edge Cases

- A player draws nothing: their turn is skipped. If nobody draws, the round ends.
- Two players submit the same fake title: it is shown once, and both earn points from it.
- Few fake titles arrive: the game adds its own so there are at least four choices.
- Time runs out while drawing: whatever has been drawn is used.
- Everyone disconnects: the current phase waits for its timer instead of rushing ahead.
- The same player opens a second tab: the newest tab takes over.
- A room is left idle for two hours with nobody connected: it is deleted.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Anyone MUST be able to create a room and get a four-letter code and a scannable link.
- **FR-002**: Players MUST be able to join with only the code and a name of 1 to 12 characters.
- **FR-003**: A room MUST hold 3 to 8 players, with unique names, and accept joins only in the lobby.
- **FR-004**: The lead player (the longest-standing connected player) MUST be able to start the game, choose one or two rounds and how hard the prompts are, remove players in the lobby, and start a new game.
- **FR-005**: Each player MUST get a different prompt every round, with no repeats until the room has used them all.
- **FR-006**: Players MUST be able to draw with nine colours and two line widths, erase, undo, and clear.
- **FR-007**: Each phase MUST end when every active player is done or when its timer runs out, whichever is first.
- **FR-008**: The real title, authors, and votes MUST NOT be sent to any device before the reveal.
- **FR-009**: Players MUST NOT be able to vote for their own fake title, or on their own drawing.
- **FR-010**: Scoring MUST be: 1,000 to a player who picks the real title or types it instead of a fake one, 1,000 to the artist for each such pick, and 500 to a fake title's author for each player it fools.
- **FR-011**: A returning device MUST resume as the same player without re-entering anything.
- **FR-012**: The shared screen MUST show the phase, who is still working, and the time left, and MUST NOT need any input after the room is created.
- **FR-013**: Rooms MUST be isolated from each other and survive a server restart.
- **FR-014**: The lobby and drawing screens MUST tell first-time players that everyone draws a different prompt at once, and that the drawings are then guessed one at a time.
- **FR-015**: Prompts MUST come in three levels: easy (a plain thing), medium (one clear, silly picture, the default), and hard (an odd idea). The game's own fake titles MUST come from the same level. Within a level, each prompt MUST be its own idea, with no repeated pattern. No prompt or fake title starts with "a" or "an".

### Key Entities

- **Room**: A code, its settings, the current phase and its deadline.
- **Player**: A name, a colour and symbol, a score, and whether they are connected.
- **Drawing**: An artist, a prompt, and the strokes, for one round.
- **Title option**: A title for a drawing: the real one, a fake by one or more players, or one the game added.
- **Vote**: One player's pick for one drawing.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new player goes from scanning the code to the lobby in under 20 seconds.
- **SC-002**: An action by one player shows on every screen in under half a second on home wifi.
- **SC-003**: A reloaded phone is back in the game within 3 seconds.
- **SC-004**: Four players finish a one-round game in under 10 minutes.
- **SC-005**: Titles are readable on a TV from 3 metres.

## Assumptions

- Everyone can see the shared screen; it carries the reveal.
- Players on a home network can reach the host laptop (guest wifi often blocks this).
- Friends play together, so there is no profanity filter or moderation yet.
- Out of scope for this feature: sound, custom prompts, an audience, a built-in Cast button, and accounts.
