// Plays a whole game in real browsers: one shared screen and four phones.
// Start the game first with `npm run play` or `npm run dev`.
import { mkdir } from "node:fs/promises";
import { chromium, devices } from "playwright";

const BASE = process.env.SCRIBLUFF_URL ?? "http://localhost:5173";
const SHOTS = new URL("./shots/", import.meta.url).pathname;
const NAMES = ["Ana", "Bo", "Christabelle", "Dee"];
const BLUFFS = [
  ["my uncle after lunch", "a bowling ball with legs", "the mayor of nowhere", "regret"],
  ["Tax season.", "gravity's favourite child", "a man made of soup", "hide and seek champion"],
  ["wet handshake", "the last dodo", "an inflatable professor", "monday"],
  ["two left feet", "somebody's lost balloon", "a disappointed lollipop", "dance like nobody paid"],
];
const problems = [];

await mkdir(SHOTS, { recursive: true });
const browser = await chromium.launch();
try {
  await play();
} catch (error) {
  for (const context of browser.contexts()) {
    for (const [i, page] of context.pages().entries()) {
      const n = browser.contexts().indexOf(context);
      await page.screenshot({ path: `${SHOTS}failed-${n}-${i}.png` });
    }
  }
  if (problems.length) console.error(problems.join("\n"));
  throw error;
} finally {
  await browser.close();
}
if (problems.length) throw new Error(`Browser errors:\n${problems.join("\n")}`);
console.log("Finished a full game with no browser errors");

async function play() {
  const tv = watch(await browser.newPage({ viewport: { width: 1920, height: 1080 } }), "tv");
  tv.setDefaultTimeout(15_000);
  const tvShot = (name) => tv.screenshot({ path: `${SHOTS}tv-${name}.png` });
  await tv.goto(BASE);
  await tvShot("0-home");
  await tv.getByRole("button", { name: "Put a game on this screen" }).click();
  await tv.waitForURL(/\/tv\/[A-Z]{4}$/);
  const code = tv.url().slice(-4);

  const phones = [];
  for (const name of NAMES) {
    const context = await browser.newContext({ ...devices["iPhone 14"] });
    const page = watch(await context.newPage(), name);
    page.setDefaultTimeout(10_000);
    if (name === "Ana") {
      await page.goto(BASE);
      await page.getByLabel("Room code").fill(code.toLowerCase());
      await page.getByRole("button", { name: "Join" }).click();
    } else {
      await page.goto(`${BASE}/${code}`);
    }
    await page.getByLabel(/Your name/).fill(name);
    if (name === "Bo") await page.screenshot({ path: `${SHOTS}phone-1-join.png` });
    await page.getByRole("button", { name: "Join" }).click();
    await page.getByRole("heading", { name: /You're/ }).waitFor();
    phones.push({ name, page });
  }
  const shot = (i, name) => phones[i].page.screenshot({ path: `${SHOTS}phone-${name}.png` });
  await tv.getByText("Ana can start the game").waitFor();
  await tvShot("1-lobby");
  await shot(0, "2-lobby");

  await phones[0].page.getByRole("radio", { name: "1" }).click();
  await phones[0].page.getByRole("radio", { name: "easy" }).click();
  await phones[0].page.getByText("Plain things, like").waitFor();
  await phones[0].page.getByRole("button", { name: "Start" }).click();

  for (const [i, { page }] of phones.entries()) {
    await scribble(page, i);
    if (i === 1) {
      // A reload in the middle of drawing must keep the drawing.
      await page.waitForTimeout(600);
      await page.reload();
      await page.getByRole("button", { name: "Undo" }).waitFor();
      if (await page.getByRole("button", { name: "Undo" }).isDisabled()) {
        throw new Error("The drawing was lost on reload");
      }
      await shot(1, "3-draw");
    }
    if (i === 3) await tvShot("2-drawing");
    await page.getByRole("button", { name: "Done" }).click();
  }

  for (let turn = 0; turn < NAMES.length; turn++) {
    await tv.getByRole("heading", { name: "What on earth is this?" }).waitFor({ timeout: 40_000 });
    if (turn === 0) await tvShot("3-titling");
    const artist = await tv.locator("figcaption .tag-name").textContent();
    for (const [i, { name, page }] of phones.entries()) {
      if (name === artist) continue;
      const input = page.getByLabel(/Make up a title/);
      await input.fill(BLUFFS[turn][i]);
      if (turn === 0) await page.screenshot({ path: `${SHOTS}phone-4-title.png` });
      await page.getByRole("button", { name: "Submit" }).click();
      await page.getByText("Your bluff is in").or(page.getByText("Which title is real?")).waitFor();
      console.log(`turn ${turn + 1}: ${name} bluffed`);
    }
    await tv.getByRole("heading", { name: "Which title is real?" }).waitFor();
    if (turn === 1) {
      await tv.reload();
      await tv.getByRole("heading", { name: "Which title is real?" }).waitFor();
    }
    if (turn === 0) await tvShot("4-voting");
    for (const [i, { name, page }] of phones.entries()) {
      if (name === artist) continue;
      const cards = page.locator(".phone-cards button:enabled");
      await cards.first().waitFor();
      if (turn === 0) await page.screenshot({ path: `${SHOTS}phone-5-vote.png` });
      await cards.nth((i + turn) % (await cards.count())).click();
    }
    await tv.getByRole("heading", { name: "Who fell for it?" }).waitFor();
    await tv.locator(".is-current").waitFor();
    if (turn === 0) {
      await tvShot("5-reveal-step");
      await shot(0, "6-reveal");
    }
    await tv.locator(".is-truth").waitFor({ timeout: 40_000 });
    await tv.waitForTimeout(500);
    if (turn === 0) await tvShot("6-reveal-truth");
    await tv.getByRole("heading", { name: "Scores" }).waitFor({ timeout: 10_000 });
    if (turn === 0) {
      await tvShot("7-scores");
      await shot(0, "7-scores");
    }
  }

  await tv.getByRole("heading", { name: /(wins|tie)!/ }).waitFor({ timeout: 15_000 });
  await tvShot("8-final");
  await shot(0, "8-final");
  await phones[0].page.getByRole("button", { name: "Play again" }).click();
  await tv.getByText("Ana can start the game").waitFor();
}

async function scribble(page, seed) {
  const box = await page.getByLabel("Drawing area").boundingBox();
  const at = (x, y) => [box.x + (box.width * x) / 100, box.y + (box.height * y) / 100];
  const circle = (cx, cy, r, turns = 1) =>
    Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2 * turns;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
  const stroke = async (points) => {
    await page.mouse.move(...at(...points[0]));
    await page.mouse.down();
    for (const p of points.slice(1)) await page.mouse.move(...at(...p));
    await page.mouse.up();
  };
  await stroke(circle(50, 38, 24));
  await stroke(circle(42, 33, 3));
  await stroke(circle(59, 33, 3));
  await stroke([[40, 47], [46, 52 - seed * 3], [54, 52 - seed * 3], [61, 47]]);
  await page.getByRole("button", { name: "Thick" }).click();
  await page.getByRole("button", { name: ["Red", "Blue", "Green", "Pink"][seed] }).click();
  await stroke([[50, 64], [50, 84], [36, 96]]);
  await stroke([[50, 84], [65, 96]]);
  await stroke([[24, 70 - seed * 4], [50, 72], [78, 62 + seed * 4]]);
  await page.getByRole("button", { name: "Eraser" }).click();
  await stroke([[70, 20], [80, 30]]);
}

function watch(page, who) {
  page.on("pageerror", (error) => problems.push(`${who}: ${error.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`${who}: ${m.text()}`);
  });
  return page;
}
