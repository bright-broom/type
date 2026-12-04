#!/usr/bin/env node
/**
 * Renders App Store screenshots from the static export (`npm run build:static`).
 * Sizes follow App Store Connect: iPhone 6.9" 1320×2868 and iPad 13" 2064×2752.
 * Usage: node scripts/capture-app-store-screenshots.mjs [outDir] [targetDir]
 */
import { createServer } from "node:http";
import { mkdir, readFile, stat } from "node:fs/promises";
import { extname, join } from "node:path";
import { chromium } from "@playwright/test";

const SOURCE = process.argv[2] ?? "out";
const TARGET = process.argv[3] ?? "assets/app-store";
const DEVICES = [
  { name: "iphone", viewport: { width: 440, height: 956 }, scale: 3 },
  { name: "ipad", viewport: { width: 1032, height: 1376 }, scale: 2 },
];
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
/** Long enough for the home highlighter to finish and the countdown to end. */
const SETTLE_MS = 2_500;
const COUNTDOWN_MS = 4_000;
const TYPED_PREFIX_LENGTH = 8;

async function isFile(path) {
  return stat(path).then(
    (entry) => entry.isFile(),
    () => false,
  );
}

function serve(root) {
  const server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://local").pathname);
    for (const file of [join(root, path), join(root, `${path}.html`), join(root, path, "index.html")]) {
      if (await isFile(file)) {
        response.writeHead(200, { "content-type": CONTENT_TYPES[extname(file)] ?? "application/octet-stream" });
        response.end(await readFile(file));
        return;
      }
    }
    response.writeHead(404).end();
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

const SCENES = [
  { name: "1-home", run: async () => {} },
  {
    name: "2-tokyo",
    run: async (page) => {
      await page.getByRole("radio", { name: /東京地名/ }).check({ force: true });
    },
  },
  {
    name: "3-typing",
    run: async (page) => {
      await page.getByRole("button", { name: /60秒練習する/ }).click();
      await page.waitForTimeout(COUNTDOWN_MS);
      // Type the real prefix of whichever prompt was drawn, so the shot shows progress, not misses.
      const remaining = (await page.locator(".roman-remaining").textContent()) ?? "";
      await page.keyboard.type(remaining.slice(0, TYPED_PREFIX_LENGTH));
    },
  },
  {
    name: "4-takken",
    run: async (page, origin) => {
      await page.goto(`${origin}/takken`);
    },
  },
];

const server = await serve(SOURCE);
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
await mkdir(TARGET, { recursive: true });
try {
  for (const device of DEVICES) {
    for (const scene of SCENES) {
      const context = await browser.newContext({
        viewport: device.viewport,
        deviceScaleFactor: device.scale,
        hasTouch: true,
      });
      const page = await context.newPage();
      await page.goto(`${origin}/`);
      await scene.run(page, origin);
      await page.waitForTimeout(SETTLE_MS);
      await page.screenshot({ path: join(TARGET, `${device.name}-${scene.name}.png`), omitBackground: false });
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`App Store screenshots written to ${TARGET}`);
