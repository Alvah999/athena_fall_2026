import { createRequire } from "node:module";
const REPO = "/Users/athena/Desktop/athena_fall_2026/Portfolio";
const require = createRequire(`${REPO}/package.json`);
const { chromium } = require("@playwright/test");

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await page.goto("http://127.0.0.1:3100/?capture=1", { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="scene-canvas"] canvas');
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(2500);
await page.addStyleTag({ content: "nextjs-portal{display:none !important}" });
await page.evaluate(() => window.__journeySetProgress?.(0.5));
await page.waitForTimeout(2500);
await page.screenshot({ path: `${REPO}/.delivery-tmp/check-p050.png` });
console.log("ok", await page.evaluate(() => document.querySelector(".journey")?.getAttribute("data-progress")));
await browser.close();
