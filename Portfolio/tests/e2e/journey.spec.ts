import { expect, test } from "@playwright/test";
import { readProgress, scrollDocument, scrollToProgress } from "./helpers";

/**
 * The live, damped scroll path.
 *
 * These cases deliberately use real document scrolling rather than the capture
 * hook, so they cover the same path a visitor takes. The chapter announcement
 * is the invisible aria-live line in the HUD; the visible narration is the
 * bubble anchored above Mini KHUSLEN.
 */

test.describe("the journey itself", () => {
  test("scrolling to the hobby room announces its chapter", async ({
    page,
  }) => {
    await scrollToProgress(page, 0.72);

    const live = page.locator(".journey-lower [aria-live]");
    await expect(live).toContainText("The hobby room", { timeout: 10_000 });
    expect(await readProgress(page)).toBeGreaterThan(0.69);
  });

  test("the bubble speaks the current chapter above the character", async ({
    page,
  }) => {
    await scrollToProgress(page, 0.72);

    const layer = page.locator(".speech-layer");
    await expect(layer).toHaveAttribute("data-mode", "journey");
    await expect(layer).toBeVisible();

    const bubble = page.locator(".speech-bubble");
    await expect(bubble).toBeVisible();
    await expect(bubble).toContainText("Not everything I make is for a screen.", {
      timeout: 10_000,
    });
    await expect(bubble.locator(".speech-speaker")).toHaveText(
      "Mini KHUSLEN",
    );

    // It is positioned against the projected head, not fixed to the HUD: the
    // placement is one of four anchored options and the transform is a
    // pixel translation within the stage.
    await expect(bubble).toHaveAttribute(
      "data-placement",
      /^(above|right|left|below)$/,
    );
    const transform = await bubble.evaluate(
      (element) => element.style.transform,
    );
    expect(transform).toMatch(
      /^translate3d\(-?\d+(\.\d+)?px, -?\d+(\.\d+)?px, 0(px)?\)$/,
    );
  });

  test("a dismissed chapter stays quiet until the story moves on", async ({
    page,
  }) => {
    await scrollToProgress(page, 0.72);
    const bubble = page.locator(".speech-bubble");
    await expect(bubble).toContainText("Not everything I make is for a screen.", {
      timeout: 10_000,
    });

    await page.getByRole("button", { name: "Dismiss the greeting" }).click();
    await expect(page.locator(".speech-layer")).toBeHidden();

    // The line does not reappear while the visitor stays in this chapter.
    await page.waitForTimeout(400);
    await expect(page.locator(".speech-layer")).toBeHidden();

    // Moving into the study brings the next chapter's line back.
    await scrollDocument(page, 0.85);
    await expect(page.locator(".speech-layer")).toBeVisible({ timeout: 10_000 });
    await expect(page.locator(".speech-bubble")).toContainText(
      "The serious folder. It's smaller than it looks.",
      { timeout: 10_000 },
    );
  });

  test("the ending holds at the campfire without moving itself", async ({
    page,
  }) => {
    await scrollToProgress(page, 1);
    await page.waitForTimeout(1_000);
    const before = await readProgress(page);
    expect(before).toBeGreaterThanOrEqual(0.97);

    await page.waitForTimeout(750);
    // Idle time, light and stars never write progress.
    expect(await readProgress(page)).toBe(before);
    await expect(page.locator(".journey-lower [aria-live]")).toContainText(
      "The campfire",
    );
  });
});
