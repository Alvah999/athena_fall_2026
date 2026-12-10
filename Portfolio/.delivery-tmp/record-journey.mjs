/**
 * Continuous headless video of the full scroll journey:
 * closed book -> opening -> every district -> closing, no cuts.
 */
import { createRequire } from "node:module";

const REPO = "/Users/athena/Desktop/athena_fall_2026/Portfolio";
const require = createRequire(`${REPO}/package.json`);
const { chromium } = require("@playwright/test");

const OUT = `${REPO}/docs/captures/delivery`;
const DURATION_MS = 75_000;

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  recordVideo: { dir: OUT, size: { width: 1440, height: 900 } },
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
await page.waitForTimeout(3500); // let the GLB settle and ambient motion start
await page.addStyleTag({ content: "nextjs-portal{display:none !important}" });

const report = await page.evaluate(
  ({ duration }) =>
    new Promise((resolve) => {
      const journey = document.querySelector(".journey");
      const max = journey
        ? journey.offsetTop + journey.offsetHeight - window.innerHeight
        : document.documentElement.scrollHeight - window.innerHeight;
      const start = performance.now();
      let frames = 0;
      function step(now) {
        const k = Math.min(1, (now - start) / duration);
        // Smoothstep: gentle start and settle, continuous in between.
        const eased = k * k * (3 - 2 * k);
        window.scrollTo(0, max * eased);
        frames += 1;
        if (k < 1) {
          requestAnimationFrame(step);
        } else {
          resolve({ frames, max, scrollY: window.scrollY });
        }
      }
      requestAnimationFrame(step);
    }),
  { duration: DURATION_MS },
);

await page.waitForTimeout(4000); // hold the closed-book endpoint
const video = page.video();
await context.close();
await video.saveAs(`${OUT}/journey-full.webm`);
console.log("video saved", report, "errors:", JSON.stringify(errors));
await browser.close();
