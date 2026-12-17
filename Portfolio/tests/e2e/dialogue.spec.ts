import { expect, test, type Page } from "@playwright/test";

/**
 * Speech-bubble conversation contracts: progress windows surface Mini KHUSLEN's
 * lines, optional visitor replies update her follow-up, and capture mode still
 * settles chapter titles used by the visual suite.
 */

const STAGE = '[data-testid="journey-stage"]';

async function openCapture(page: Page) {
  await page.goto("/?capture=1");
  await page.waitForFunction(
    () =>
      typeof (window as unknown as { __journeySetProgress?: unknown })
        .__journeySetProgress === "function",
    undefined,
    { timeout: 20_000 },
  );
  await page.waitForSelector(
    '[data-testid="scene-canvas"], [data-testid="scene-fallback"]',
    { timeout: 20_000 },
  );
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

test.describe("dialogue and speech bubbles", () => {
  test("opening beat shows her line and a visitor reply updates follow-up", async ({
    page,
  }) => {
    await openCapture(page);
    await setProgress(page, 0.12);

    const bubble = page.locator('[data-testid="speech-bubble"]').first();
    await expect(bubble).toContainText("Oh. You're here.", { timeout: 8_000 });

    const replies = page.locator('[data-testid="speech-replies"]');
    await expect(replies).toBeVisible();
    await replies.getByRole("button", { name: "Hi!" }).click();

    await expect(bubble).toContainText("Don't get used to it.", {
      timeout: 5_000,
    });
    await expect(replies).toHaveCount(0);
  });

  test("campfire farewell beat is reachable before the fold", async ({
    page,
  }) => {
    await openCapture(page);
    await setProgress(page, 0.88);

    await expect(page.locator('[data-testid="chapter-copy"]')).toContainText(
      "Don't touch anything.",
    );
    // Closing chapter threshold is 0.9; at 0.88 we are still in studio/cottage
    // copy while the campfire dialogue line is live in the bubble.
    const bubble = page.locator('[data-testid="speech-bubble"]').first();
    await expect(bubble).toContainText(/fire|Sit/i, { timeout: 8_000 });
  });

  test("endpoints keep the closed-book chapter titles", async ({ page }) => {
    await openCapture(page);
    await setProgress(page, 0);
    await expect(page.locator('[data-testid="chapter-copy"]')).toContainText(
      "A lavender book, closed.",
    );
    await setProgress(page, 1);
    await expect(page.locator('[data-testid="chapter-copy"]')).toContainText(
      "Exactly where we started.",
    );
  });
});
