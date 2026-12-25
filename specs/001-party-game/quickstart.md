# Quickstart: check that Scribluff works

Needs Node 22.19 or later.

```bash
npm install
npm run check   # types and tests
npm run play    # build and serve on your wifi
```

1. Open the printed `localhost` address on the laptop and choose **Put a game on this screen**.
2. Scan the QR code with three phones on the same wifi, and enter names.
3. On the first phone to join, press **Start**.
4. Draw, bluff, and vote. Each phase moves on as soon as everyone is done.
5. While drawing, reload one phone. The sketch so far should still be there.
6. During voting, refresh the shared screen. The same drawing and options should return.

`npm run e2e` does the same with four simulated phones while `npm run play` is running,
and saves screenshots to `e2e/shots/`.

If a phone can't open the link, check that it isn't on guest wifi and that the laptop's
firewall allows Node. If the QR code shows the wrong address, set it:
`SCRIBLUFF_HOST=192.168.1.20 npm run play`.
