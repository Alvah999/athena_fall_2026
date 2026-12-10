import { expect, test, type Page } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Endpoint composition evidence for the closed-book opening and its replay.
 *
 * This spec is deliberately desktop-only: the artefact is a 1440x900 @1x
 * comparison frame, matching docs/captures/qa. It captures p=0 and p=1 with
 * the HUD and Next.js overlay hidden, the same convention as
 * tools/verify-endpoints.mjs, and confirms the public p=1 replay state before
 * hiding the HUD.
 *
 * Pixel comparison is NOT duplicated here. tools/verify-endpoints.mjs already
 * compares p=0, p=1 and the replay frame with its dependency-free canvas and
 * fixed thresholds (MAX_PCT_DIFF=0.15%, MAX_MEAN_DELTA=1.0). Run that tool for
 * the numeric pass/fail; this spec only proves the final files exist at the
 * expected size and that replay returns the state to p=0.
 */

const STAGE = '[data-testid="journey-stage"]';
const SCENE = '[data-testid="scene-canvas"], [data-testid="scene-fallback"]';
const OUT_DIR = path.join(process.cwd(), "docs", "captures", "qa");

async function openCapture(page: Page) {
  await page.goto("/sketchbook?capture=1&quality=high");
  await page.waitForFunction(
    () =>
      typeof (window as unknown as { __journeySetProgress?: unknown })
        .__journeySetProgress === "function",
    undefined,
    { timeout: 20_000 },
  );
  await page.waitForSelector(SCENE, { timeout: 20_000 });
  await page.waitForSelector(STAGE, { timeout: 20_000 });
  await page.evaluate(() => document.fonts.ready);
}

async function setProgress(page: Page, value: number) {
  await page.evaluate((next) => {
    (
      window as unknown as { __journeySetProgress?: (v: number) => void }
    ).__journeySetProgress?.(next);
  }, value);
  await expect(page.locator(STAGE)).toHaveAttribute(
    "data-progress",
    value.toFixed(4),
  );
  await page.waitForTimeout(320);
}

/** PNG IHDR width/height, without adding an image dependency. */
async function pngSize(file: string) {
  const buffer = await readFile(file);
  expect(buffer.subarray(1, 4).toString("ascii"), `${file} is a PNG`).toBe(
    "PNG",
  );
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
    bytes: buffer.byteLength,
  };
}

test.describe("endpoint composition", () => {
  test.skip(({ isMobile }) => isMobile, "1440x900 desktop artefact only");

  test("captures the closed-book endpoints and replays to the opening", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openCapture(page);

    const stage = page.locator(STAGE);
    const previous = page.getByRole("button", { name: "Previous chapter" });
    const next = page.getByRole("button", { name: "Next chapter" });
    const replay = page.getByRole("button", { name: "Open the book again" });

    // p=1 state before any screenshot styling hides the HUD.
    await setProgress(page, 1);
    await expect(previous).toBeEnabled();
    await expect(next).toBeDisabled();
    await expect(replay).toBeVisible();
    await expect(page.locator('[data-testid="chapter-copy"]')).toContainText(
      "Exactly where we started.",
    );

    // Capture mode does not scroll the document, so move the real scroll to
    // the end before replay; this makes the replay path exercise scroll and
    // measurement rather than a no-op scrollTo(0).
    await page.evaluate(async () => {
      await document.fonts.ready;
      const track = document.querySelector(".journey");
      if (!(track instanceof HTMLElement)) throw new Error("journey missing");
      const top = track.getBoundingClientRect().top + window.scrollY;
      const total = Math.max(1, track.offsetHeight - window.innerHeight);
      const html = document.documentElement;
      const previousBehavior = html.style.scrollBehavior;
      html.style.scrollBehavior = "auto";
      window.scrollTo(0, top + total);
      html.style.scrollBehavior = previousBehavior;
    });
    await expect
      .poll(
        async () =>
          Number(await stage.getAttribute("data-progress")),
        { timeout: 10_000 },
      )
      .toBeGreaterThan(0.99);

    await replay.click();
    await expect
      .poll(
        async () =>
          Number(await stage.getAttribute("data-progress")),
        { timeout: 15_000 },
      )
      .toBeLessThanOrEqual(0.01);
    await expect(previous).toBeDisabled();
    await expect(next).toBeEnabled();
    await expect(replay).toHaveCount(0);
    await expect(page.locator('[data-testid="chapter-copy"]')).toContainText(
      "A lavender book, closed.",
    );

    // Freeze the same layers as tools/verify-endpoints.mjs.
    await page.addStyleTag({
      content: [
        ".journey-hud{display:none !important}",
        "nextjs-portal{display:none !important}",
        "*{animation:none !important;transition:none !important;caret-color:transparent !important}",
      ].join("\n"),
    });

    await mkdir(OUT_DIR, { recursive: true });

    await setProgress(page, 0);
    const p0File = path.join(OUT_DIR, "update-endpoint-p000.png");
    await page.screenshot({
      path: p0File,
      animations: "disabled",
      caret: "hide",
    });

    await setProgress(page, 1);
    const p1File = path.join(OUT_DIR, "update-endpoint-p100.png");
    await page.screenshot({
      path: p1File,
      animations: "disabled",
      caret: "hide",
    });

    for (const file of [p0File, p1File]) {
      const size = await pngSize(file);
      expect(size.width, `${file} width`).toBe(1440);
      expect(size.height, `${file} height`).toBe(900);
      expect(size.bytes, `${file} is non-empty`).toBeGreaterThan(10_000);
    }
  });
});
