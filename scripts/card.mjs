/**
 * Draws public/og.png, the picture a link to the site unfolds into when it is pasted
 * into a message or a post.
 *
 * It is a small page, set in the site's own typeface, photographed by the Chrome that
 * is already installed on this machine. Nothing is added to the project to do it.
 *
 *   npm run card
 *
 * Run it again after changing the name or the line under it in src/data/site.ts, and
 * commit the result. If Chrome is somewhere unusual, say where:
 *
 *   CHROME_PATH=/path/to/chrome npm run card
 */

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { intro, person } from "../src/data/site.ts";

const WIDTH = 1200;
const HEIGHT = 630;

const root = fileURLToPath(new URL("..", import.meta.url));
const out = join(root, "public", "og.png");
const font = readFileSync(join(root, "src/assets/fonts/Newsreader-roman.woff2")).toString("base64");
const host = new URL(person.url).host.replace(/^www\./, "");

// The same paper, ink and type as the page (see src/styles/global.css).
const html = `<!doctype html>
<meta charset="utf-8">
<style>
  @font-face {
    font-family: Newsreader;
    font-weight: 200 800;
    src: url(data:font/woff2;base64,${font}) format("woff2");
  }
  * { box-sizing: border-box; margin: 0; }
  body {
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 72px 84px 76px;
    background: #fbfbf8;
    color: #131312;
    font-family: Newsreader, Georgia, serif;
    font-optical-sizing: auto;
    -webkit-font-smoothing: antialiased;
  }
  .where { font-size: 30px; font-weight: 500; }
  h1 { font-size: 176px; font-weight: 500; line-height: 0.9; letter-spacing: -0.032em; }
  p { margin-top: 30px; color: #6e6d68; font-size: 44px; font-weight: 380; line-height: 1.16; letter-spacing: -0.017em; text-wrap: balance; }
</style>
<div class="where">${host}</div>
<div>
  <h1>${person.name}</h1>
  <p>${intro.card}</p>
</div>`;

const chrome = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].find((path) => path && existsSync(path));

if (!chrome) {
  console.error("Could not find Chrome. Set CHROME_PATH to where it is and try again.");
  process.exit(1);
}

// Start Chrome with nothing on screen, and wait for it to say where it is listening.
const profile = mkdtempSync(join(tmpdir(), "card-"));
const browser = spawn(
  chrome,
  ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "about:blank"],
  { stdio: ["ignore", "ignore", "pipe"] },
);

try {
  const address = await new Promise((resolve, reject) => {
    let said = "";
    browser.stderr.on("data", (chunk) => {
      said += chunk;
      const found = said.match(/DevTools listening on (ws:\/\/\S+)/);
      if (found) resolve(found[1]);
    });
    browser.on("exit", () => reject(new Error("Chrome closed before it could be used.")));
    setTimeout(() => reject(new Error("Chrome took too long to start.")), 20_000);
  });

  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error("Could not talk to Chrome."));
  });

  // Chrome answers each request by its number.
  let count = 0;
  const waiting = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    const asked = waiting.get(message.id);
    if (!asked) return;
    waiting.delete(message.id);
    if (message.error) asked.reject(new Error(message.error.message));
    else asked.resolve(message.result);
  };
  const ask = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++count;
      waiting.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  const { targetId } = await ask("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await ask("Target.attachToTarget", { targetId, flatten: true });
  const page = (method, params) => ask(method, params, sessionId);

  await page("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  const { frameTree } = await page("Page.getFrameTree");
  await page("Page.setDocumentContent", { frameId: frameTree.frame.id, html });
  // The typeface is in the page itself, but it still has to be decoded before the photograph.
  await page("Runtime.evaluate", { expression: "document.fonts.ready.then(() => new Promise(requestAnimationFrame))", awaitPromise: true });
  const { data } = await page("Page.captureScreenshot", { format: "png" });

  writeFileSync(out, Buffer.from(data, "base64"));
  console.log(`Drew ${out.replace(root, "")} (${WIDTH} by ${HEIGHT}).`);
  await ask("Browser.close").catch(() => {});
} finally {
  // Chrome is still writing to its folder as it shuts down, so let it finish first.
  if (browser.exitCode === null) {
    const closed = new Promise((resolve) => browser.once("exit", resolve));
    browser.kill();
    await closed;
  }
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
