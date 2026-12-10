import { createRequire } from "node:module";
const REPO = "/Users/athena/Desktop/athena_fall_2026/Portfolio";
const require = createRequire(`${REPO}/package.json`);
const { chromium } = require("@playwright/test");

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`file://${REPO}/docs/captures/delivery/journey-full.mp4`);
await page.waitForFunction(() => {
  const v = document.querySelector("video");
  return v && v.readyState >= 2 && v.duration > 0;
});
const info = await page.evaluate(() => {
  const v = document.querySelector("video");
  return { duration: v.duration, width: v.videoWidth, height: v.videoHeight };
});
console.log("VIDEO", JSON.stringify(info));
for (const [name, t] of [["start", 0.1], ["mid", 37.5], ["end", 74.5]]) {
  await page.evaluate(async (time) => {
    const v = document.querySelector("video");
    v.pause();
    v.currentTime = time;
    await new Promise((r) => v.addEventListener("seeked", r, { once: true }));
  }, t);
  const shot = await page.screenshot({ path: `${REPO}/.delivery-tmp/video-${name}.png` });
  console.log("FRAME", name, shot.length, "bytes");
}
await browser.close();
