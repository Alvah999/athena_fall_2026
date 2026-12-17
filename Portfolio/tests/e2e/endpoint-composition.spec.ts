import { expect, test, type Page } from "@playwright/test";
import {
  STAGE,
  openCapture,
  scrollToProgress,
} from "./helpers";

/**
 * Timeline determinism with restored endpoint parity.
 *
 * `p=0` and `p=1` both announce the opening / closing bedroom composition.
 * Every checkpoint must read identically forward and reverse; Replay returns
 * the real scroll to the start.
 */

const CHAPTER_STARTS = [
  { threshold: 0, label: "Prologue. The book on the desk" },
  { threshold: 0.08, label: "The cover opens. Come on!" },
  { threshold: 0.15, label: "Arrival. Over the alpine ridge" },
  { threshold: 0.25, label: "Chapter one. Унана" },
  { threshold: 0.31, label: "Chapter two. LOUVE" },
  { threshold: 0.37, label: "Chapter three. FORMA" },
  { threshold: 0.43, label: "Chapter four. MONAD" },
  { threshold: 0.48, label: "Chapter five. SOLARIS" },
  { threshold: 0.54, label: "Chapter six. ТАЛЫН ТУУРАЙ" },
  { threshold: 0.6, label: "Detour. Forest adventure" },
  { threshold: 0.7, label: "Home stretch. Cottage and garden" },
  { threshold: 0.85, label: "Farewell. Hilltop campfire" },
  { threshold: 0.95, label: "Epilogue. The book closes" },
] as const;

const CHECKPOINTS = [
  0, 0.04, 0.08, 0.12, 0.15, 0.2, 0.25, 0.31, 0.37, 0.43, 0.48, 0.54, 0.6,
  0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1,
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

  test("endpoints announce bedroom composition (open and closed book)", async ({
    page,
  }) => {
    await openCapture(page);
    await setProgress(page, 0);
    expect(await readLabel(page)).toBe("Prologue. The book on the desk");
    await setProgress(page, 1);
    expect(await readLabel(page)).toBe("Epilogue. The book closes");
  });

  test("replay from the end returns the real scroll to the opening", async ({
    page,
  }) => {
    await scrollToProgress(page, 1);
    await expect(page.locator(".journey-lower [aria-live]")).toContainText(
      "The book closes",
    );
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Replay", exact: true }).click();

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
