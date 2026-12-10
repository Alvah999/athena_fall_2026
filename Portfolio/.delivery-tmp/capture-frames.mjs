/**
 * Continuous headless frame capture of the full scroll journey:
 * closed book -> opening -> every district -> closing, no cuts.
 * Frames are indexed (not time-driven) so the encoded video is smooth.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const REPO = "/Users/athena/Desktop/athena_fall_2026/Portfolio";
const require = createRequire(`${REPO}/package.json`);
const { chromium } = require("@playwright/test");

const OUT = `${REPO}/.delivery-tmp/frames`;
const N = 900; // 75s at 12fps
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});

await page.goto("http://127.0.0.1:3100/", { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="scene-canvas"] canvas');
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(3500); // GLB settle + ambient motion start
await page.addStyleTag({ content: "nextjs-portal{display:none !important}" });

const max = await page.evaluate(() => {
  const journey = document.querySelector(".journey");
  return journey
    ? journey.offsetTop + journey.offsetHeight - window.innerHeight
    : document.documentElement.scrollHeight - window.innerHeight;
});
console.log("scroll max", max);

const nextPaint = () =>
  page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))),
  );

for (let i = 0; i < N; i++) {
  const k = i / (N - 1);
  const eased = k * k * (3 - 2 * k); // smoothstep, matches the live scroll feel
  await page.evaluate((y) => window.scrollTo(0, y), max * eased);
  await nextPaint();
  await page.screenshot({
    path: path.join(OUT, `frame-${String(i + 1).padStart(4, "0")}.jpg`),
    type: "jpeg",
    quality: 90,
  });
  if ((i + 1) % 100 === 0) console.log("frames", i + 1);
}

console.log("done", N, "errors:", JSON.stringify(errors));
await context.close();
await browser.close();
