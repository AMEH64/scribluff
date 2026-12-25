# Scribluff

A drawing and bluffing party game for 3 to 8 people in one room. Everyone gets an odd
thing to draw on their phone. The others invent fake titles for each drawing, then try to
spot the real one. You score by spotting it, by being understood, and by fooling people.

## Play at home

You need [Node](https://nodejs.org) 22.19 or later on a laptop. You don't need a
Cloudflare account.

```bash
npm install
npm run play
```

1. Open <http://localhost:5173> on the laptop and choose **Put a game on this screen**.
2. Get that page onto the TV: cast the tab from Chrome's menu, mirror with AirPlay, or use an HDMI cable.
3. Everyone scans the QR code with a phone on the same wifi.
4. The first person to join starts the game from their phone.

**A phone can't connect?** Check that it isn't on guest wifi, and that the laptop's firewall
allows Node. If the QR code has the wrong address, set it yourself:
`SCRIBLUFF_HOST=192.168.1.20 npm run play`.

## How it works

Each room is a [Durable Object](https://developers.cloudflare.com/durable-objects/): one small
server with its own storage that runs the timers, keeps score, and talks to every device over
WebSockets. The phones and the shared screen only draw what the room tells them. Cloudflare's
tools run it on your laptop, and the same code can be deployed to the internet.

| Path | What's there |
|------|--------------|
| `src/game/` | The rules and prompts, with no network or storage |
| `src/worker/` | The HTTP routes and the room |
| `src/client/` | The phone and TV pages |
| `test/`, `e2e/` | Rule and room tests, and a script that plays a whole game |
| `specs/` | What we're building and how far along it is |

## Credits

The easy and medium prompts use words selected from the category list of Google's
[Quick, Draw! dataset](https://github.com/googlecreativelab/quickdraw-dataset), made available by
Google, Inc. under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The twists are ours.

## Work on it

```bash
npm run dev     # live reload
npm run check   # types and tests
npm run e2e     # play a full game in browsers, while dev or play is running
```

`npm run e2e` needs a browser the first time: `npx playwright install chromium`.

Requirements and progress are tracked with [Spec Kit](https://github.com/github/spec-kit). Read
[the spec](specs/001-party-game/spec.md) and [the tasks](specs/001-party-game/tasks.md). To add a
feature, open Claude Code here and run `/speckit-specify`, then `/speckit-plan`,
`/speckit-tasks`, and `/speckit-implement`.
