import { expect, test } from "@playwright/test";
import {
  openCapture,
  openExperience,
  readProgress,
  scrollDocument,
  setProgress,
} from "./helpers";

/**
 * The live, damped scroll path plus settled capture checks for chapter copy.
 */

test.describe("the journey itself", () => {
  test("scrolling to the cottage announces its chapter", async ({ page }) => {
    await openExperience(page);
    await scrollDocument(page, 0.72);

    const live = page.locator(".journey-lower [aria-live]");
    await expect(live).toContainText("Cottage and garden", { timeout: 10_000 });
    expect(await readProgress(page)).toBeGreaterThan(0.69);
  });

  test("the bubble speaks the current chapter above the character", async ({
    page,
  }) => {
    await openCapture(page);
    await setProgress(page, 0.72);

    const layer = page.locator(".speech-layer");
    await expect(layer).toHaveAttribute("data-mode", "journey");
    await expect(layer).toBeVisible();

    const bubble = page.locator(".speech-bubble");
    await expect(bubble).toBeVisible();
    await expect(bubble).toContainText(
      "I do have a life outside coding, you know. Don't touch anything.",
      { timeout: 10_000 },
    );
    await expect(bubble.locator(".speech-speaker")).toHaveText(
      "Mini KHUSLEN",
    );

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
    await openCapture(page);
    await setProgress(page, 0.72);
    const bubble = page.locator(".speech-bubble");
    await expect(bubble).toContainText(
      "I do have a life outside coding, you know. Don't touch anything.",
      { timeout: 10_000 },
    );

    await page.getByRole("button", { name: "Dismiss the greeting" }).click();
    await expect(page.locator(".speech-layer")).toBeHidden();

    await page.waitForTimeout(400);
    await expect(page.locator(".speech-layer")).toBeHidden();

    await setProgress(page, 0.86);
    await expect(page.locator(".speech-layer")).toBeVisible({ timeout: 10_000 });
    await expect(page.locator(".speech-bubble")).toContainText(
      "You can stay a minute. Not that I care.",
      { timeout: 10_000 },
    );
  });

  test("the ending restores the closed book without writing progress itself", async ({
    page,
  }) => {
    await openCapture(page);
    await setProgress(page, 1);
    await page.waitForTimeout(1_000);
    const before = await readProgress(page);
    expect(before).toBeGreaterThanOrEqual(0.97);

    await page.waitForTimeout(750);
    expect(await readProgress(page)).toBe(before);
    await expect(page.locator(".journey-lower [aria-live]")).toContainText(
      "The book closes",
    );
  });
});
