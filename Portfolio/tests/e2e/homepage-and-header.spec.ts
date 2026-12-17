import { expect, test } from "@playwright/test";
import {
  STAGE,
  horizontalOverflow,
  openCapture,
  openExperience,
  setProgress,
} from "./helpers";

/**
 * Global chrome contract after the polish pass.
 *
 * The journey is full-bleed, so the global header is a wordmark only and is
 * CSS-suppressed while `.journey` is mounted. It returns, still navless, on
 * ordinary pages such as the 404. The site footer is removed across all
 * viewports; Chapters / Places / sound live in the journey HUD.
 */

test.describe("homepage and global header", () => {
  test("both routes are the kingdom journey", async ({ page }) => {
    await openExperience(page);
    await expect(page.locator(".journey-wordmark")).toHaveText(
      "KHUSLEN'S KINGDOM",
    );

    await page.goto("/sketchbook");
    await expect(page.locator(STAGE)).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(STAGE)).toHaveAttribute(
      "data-progress",
      "0.0000",
    );
  });

  test("the global header is a hidden, navless wordmark on the journey", async ({
    page,
  }) => {
    await openExperience(page);
    const header = page.locator(".site-header");
    await expect(header).toHaveCount(1);
    await expect(header.locator(".wordmark")).toContainText("KHUSLEN");
    await expect(header).toBeHidden();

    await expect(header.locator("nav")).toHaveCount(0);
    await expect(header.locator('a[href="/work"]')).toHaveCount(0);
    await expect(header.locator(".plain-toggle")).toHaveCount(0);
    await expect(header.locator('a[href="/"]')).toContainText("KHUSLEN");
  });

  test("the header returns on ordinary pages", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    await expect(
      page.getByRole("heading", { name: /not in the sketchbook/i }),
    ).toBeVisible();
    await expect(page.locator(".site-header")).toBeVisible();
    await expect(page.locator(".site-header nav")).toHaveCount(0);
    await expect(page.locator('.site-header a[href="/work"]')).toHaveCount(0);
    await expect(page.locator(".site-header .plain-toggle")).toHaveCount(0);
  });

  test("the site footer is removed from the journey", async ({ page }) => {
    await openExperience(page);
    await expect(page.locator(".site-footer")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Footer" })).toHaveCount(
      0,
    );
  });

  test("320px keeps the HUD inside the viewport without a footer", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openExperience(page);
    await expect
      .poll(() => horizontalOverflow(page), { timeout: 10_000 })
      .toBeLessThanOrEqual(1);

    await expect(page.locator(".site-footer")).toHaveCount(0);
    await expect(page.locator(".journey-wordmark")).toBeVisible();
    await expect(
      page.locator(".chapter-jump > summary[aria-label='Chapters']"),
    ).toBeVisible();
  });

  test("Replay appears only at the ending", async ({ page }) => {
    await openCapture(page);
    await setProgress(page, 0.5);
    await expect(page.locator(".journey-replay")).toHaveCount(0);

    await setProgress(page, 0.96);
    await expect(page.locator(".journey-replay")).toBeVisible();
  });
});
