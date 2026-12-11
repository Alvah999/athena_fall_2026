import { expect, test, type Page } from "@playwright/test";
import {
  STAGE,
  openCapture,
  scrollToProgress,
} from "./helpers";

/**
 * Timeline determinism after endpoint parity was retired.
 *
 * The bedroom (p=0) and the campfire (p=1) are intentionally different views,
 * so "p=0 equals p=1" is no longer a contract. What must hold is that the
 * timeline is a pure, reversible function of progress: every checkpoint shows
 * the same chapter when approached forward or backward, intermediate values
 * stay inside their chapter, and replay returns the real scroll to the start.
 */

/** 12 chapter starts, in the order CHAPTER_COPY declares them. */
const CHAPTER_STARTS = [
  { threshold: 0, label: "Prologue. The book on the desk" },
  { threshold: 0.15, label: "The cover opens. A kingdom, assembled" },
  { threshold: 0.28, label: "Chapter one. Унана" },
  { threshold: 0.34, label: "Chapter two. LOUVE" },
  { threshold: 0.4, label: "Chapter three. FORMA" },
  { threshold: 0.46, label: "Chapter four. MONAD" },
  { threshold: 0.52, label: "Chapter five. SOLARIS" },
  { threshold: 0.58, label: "Chapter six. ТАЛЫН ТУУРАЙ" },
  { threshold: 0.64, label: "Chapter seven. The mansion door" },
  { threshold: 0.72, label: "Inside. The hobby room" },
  { threshold: 0.85, label: "The study. KHUSLEN.exe" },
  { threshold: 0.92, label: "Afterward. The campfire" },
] as const;

/** The 16 capture checkpoints used by tools/capture.mjs. */
const CHECKPOINTS = [
  0, 0.05, 0.1, 0.15, 0.22, 0.28, 0.34, 0.4, 0.46, 0.52, 0.58, 0.64, 0.72,
  0.85, 0.92, 1,
] as const;

function chapterLabelFor(progress: number): string {
  let label = CHAPTER_STARTS[0].label;
  for (const chapter of CHAPTER_STARTS) {
    if (progress >= chapter.threshold) label = chapter.label;
  }
  return label;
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
}

async function readLabel(page: Page): Promise<string> {
  return (await page.locator(".journey-lower [aria-live]").textContent()) ?? "";
}

test.describe("deterministic timeline traversal", () => {
  test("every checkpoint reads identically forward and in reverse", async ({
    page,
  }) => {
    await openCapture(page);

    const forward: { progress: string; label: string }[] = [];
    for (const value of CHECKPOINTS) {
      await setProgress(page, value);
      const label = await readLabel(page);
      expect(label, `checkpoint ${value} chapter`).toBe(
        chapterLabelFor(value),
      );
      forward.push({
        progress: (await page.locator(STAGE).getAttribute("data-progress")) ?? "",
        label,
      });
    }

    // The same checkpoints approached from the end. A reversible timeline
    // must land on the same progress and announce the same chapter; no
    // window is allowed to depend on the direction of travel.
    for (let index = CHECKPOINTS.length - 1; index >= 0; index -= 1) {
      const value = CHECKPOINTS[index];
      await setProgress(page, value);
      const reverseLabel = await readLabel(page);
      expect(reverseLabel, `reverse checkpoint ${value} chapter`).toBe(
        forward[index].label,
      );
      expect(
        await page.locator(STAGE).getAttribute("data-progress"),
        `reverse checkpoint ${value} progress`,
      ).toBe(forward[index].progress);
    }
  });

  test("intermediate values stay inside their announced chapter", async ({
    page,
  }) => {
    await openCapture(page);

    // Between consecutive checkpoint pairs, sample the middle. These values
    // are not render captures, but the chapter announcement must still agree
    // with the timeline's own thresholds.
    for (let index = 0; index < CHECKPOINTS.length - 1; index += 1) {
      const start = CHECKPOINTS[index];
      const end = CHECKPOINTS[index + 1];
      const middle = (start + end) / 2;
      await setProgress(page, middle);
      expect(
        await readLabel(page),
        `midpoint ${middle} chapter`,
      ).toBe(chapterLabelFor(middle));
    }
  });

  test("replay from the campfire returns the real scroll to the opening", async ({
    page,
  }) => {
    await scrollToProgress(page, 1);
    await expect(page.locator(".journey-lower [aria-live]")).toContainText(
      "The campfire",
    );
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Begin again", exact: true }).click();

    await expect
      .poll(async () =>
        Number(await page.locator(STAGE).getAttribute("data-progress")),
        { timeout: 15_000 },
      )
      .toBeLessThanOrEqual(0.01);
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 15_000 })
      .toBeLessThanOrEqual(2);
    await expect(page.locator(".journey-lower [aria-live]")).toContainText(
      "The book on the desk",
    );
    await expect(page.getByTestId("return-to-village")).toHaveCount(0);
  });
});
