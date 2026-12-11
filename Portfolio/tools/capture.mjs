/**
 * Real-browser checkpoint captures for visual review.
 *
 * Usage (production server must already be running):
 *   node tools/capture.mjs --base http://127.0.0.1:3100 --out docs/captures
 *
 * Uses the site's own `?capture=1` hook so every frame is settled at an exact
 * progress value with ambient motion and parallax disabled.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
function arg(name, fallback) {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
}

const base = arg("base", "http://127.0.0.1:3100");
const outDir = path.resolve(arg("out", "docs/captures"));
// Round 3 contract: the 16 checkpoints in `src/data/journey.ts`.
const checkpoints = [
  0, 0.05, 0.1, 0.15, 0.22, 0.28, 0.34, 0.4, 0.46, 0.52, 0.58, 0.64, 0.72,
  0.85, 0.92, 1,
];

const browser = await chromium.launch({ channel: "chrome", headless: true });
const problems = [];

async function capture({ name, viewport, scale, points, clean }) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: scale,
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => problems.push(`${name}: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`${name}: ${message.text()}`);
  });

  await page.goto(`${base}/?capture=1&quality=high`, {
    waitUntil: "networkidle",
  });
  await page.waitForFunction(() => typeof window.__journeySetProgress === "function", {
    timeout: 20_000,
  });
  await page.waitForSelector('[data-testid="scene-canvas"] canvas', {
    timeout: 20_000,
  });
  await page.waitForTimeout(800);

  const fellBack = await page.locator('[data-testid="scene-fallback"]').count();
  if (fellBack > 0) {
    problems.push(`${name}: scene fell back instead of rendering WebGL`);
  }

  // The Next.js dev overlay badge is not part of the design; hide it in every
  // capture, clean or not, so review images show only the experience.
  await page.addStyleTag({
    content: "nextjs-portal{display:none !important}",
  });

  if (clean) {
    await page.addStyleTag({ content: ".journey-hud{display:none !important}" });
  }

  await mkdir(outDir, { recursive: true });
  for (const point of points) {
    await page.evaluate((value) => window.__journeySetProgress(value), point);
    await page.waitForTimeout(320);
    const label = String(Math.round(point * 100)).padStart(3, "0");
    const suffix = clean ? "-clean" : "";
    await page.screenshot({
      path: path.join(outDir, `${name}-${label}${suffix}.png`),
    });
  }

  await context.close();
}

await capture({
  name: "desktop",
  viewport: { width: 1440, height: 900 },
  scale: 1,
  points: checkpoints,
  clean: false,
});

await capture({
  name: "desktop",
  viewport: { width: 1440, height: 900 },
  scale: 1,
  points: [0, 0.1, 0.22, 0.34, 0.46, 0.58, 0.72, 0.85, 0.92, 1],
  clean: true,
});

await capture({
  name: "mobile",
  viewport: { width: 390, height: 844 },
  scale: 2,
  points: checkpoints,
  clean: false,
});

await browser.close();

if (problems.length > 0) {
  console.error("Problems observed:");
  for (const problem of [...new Set(problems)]) console.error(`- ${problem}`);
  process.exitCode = 1;
} else {
  console.log(`Captures written to ${outDir}`);
}
