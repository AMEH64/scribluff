# Research: Scribluff party game

## Where state lives

- **Decision**: One SQLite-backed Durable Object per room, addressed by the room code.
- **Rationale**: A room needs one place that orders everyone's actions, holds their open connections, fires timers, and remembers state. A Durable Object is exactly that. It runs locally in the same runtime that Cloudflare uses, so LAN play and internet play share one implementation.
- **Alternatives considered**:
  - *A Node server with in-memory rooms*: simplest for the LAN, but it loses rooms on restart and needs a rewrite or a rented server to go online.
  - *Redis or Postgres plus a socket server*: more moving parts to run for a game that lasts 20 minutes.
  - *Phone-to-phone (WebRTC)*: no server, but one device still has to be the authority, and connections are less reliable.

## How players join

- **Decision**: A web page, opened by QR code or a four-letter code. The server hands each device a random token, kept in local storage, that identifies it on return.
- **Rationale**: No install. Codes skip vowels to avoid spelling words, and skip lookalike letters.
- **Alternatives considered**: Native apps (install cost, store review, two codebases); mDNS discovery (browsers can't do it).

## Getting to the TV

- **Decision**: The shared screen is a page at `/tv/CODE` that needs no input. Cast the browser tab, mirror with AirPlay, plug in HDMI, or open it in the TV's browser.
- **Rationale**: All of these work today on a home network.
- **Alternatives considered**: A Google Cast button. It needs a custom web receiver hosted at a public HTTPS address and registered with Google, so it only makes sense after a deploy. The receiver could load this same page.

## Finding the laptop from a phone

- **Decision**: The dev and preview servers listen on all interfaces and tell the page the laptop's LAN address, which it uses in the QR code when it was opened as `localhost`. `SCRIBLUFF_HOST` overrides the guess.
- **Rationale**: `localhost` in a QR code would point at the phone itself.

## Reveal timing

- **Decision**: The server sends the whole reveal at once with a start time, and the shared screen works out which step to show from the clock.
- **Rationale**: Any screen that joins or refreshes mid-reveal lands on the same step, and the server needs one timer instead of one per step.

## Live connections

- **Decision**: Hibernatable WebSockets, full view on every change, drawings sent separately.
- **Rationale**: Views are small, so sending the whole view avoids patch bugs. Drawings can be large, so each one goes out once. Hibernation keeps an idle hosted room free of running charges.

## Prompts that are easier to draw

- **Decision**: Easy prompts are a selection of words from Google's Quick, Draw! category list. Medium and hard prompts are written one by one.
- **Rationale**: The Quick, Draw! words were chosen for people to draw in 20 seconds, and the license (CC BY 4.0) allows reuse with credit. A plain word is easy to recognize, which leaves little room for a bluff, so medium is the default.
- **Alternatives considered**: Pictionary-style lists on fan sites and in other repositories, which often don't say where their words came from. Combining Quick, Draw! words with a list of twists gave 1,500 medium prompts, but players saw the same few twists over and over.
