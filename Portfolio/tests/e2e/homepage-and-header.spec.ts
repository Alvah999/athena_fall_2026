import { expect, test } from "@playwright/test";
import { STAGE, horizontalOverflow, openExperience } from "./helpers";

/**
 * Global chrome contract after the Round 3 simplification.
 *
 * The journey is full-bleed, so the global header is a wordmark only and is
 * CSS-suppressed while `.journey` is mounted. It returns, still navless, on
 * ordinary pages such as the 404. The footer is the single navigation surface
 * and carries no Work or plain-version control.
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

  test("the footer is the only navigation surface", async ({ page }) => {
    await openExperience(page);
    const footer = page.locator(".site-footer");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeVisible();
    await expect(footer).toContainText("KHUSLEN'S KINGDOM");

    const nav = footer.getByRole("navigation", { name: "Footer" });
    await expect(nav.getByRole("link")).toHaveCount(2);
    await expect(
      nav.getByRole("link", { name: "Sketchbook", exact: true }),
    ).toHaveAttribute("href", "/");
    await expect(
      nav.getByRole("link", { name: "GitHub", exact: true }),
    ).toHaveAttribute("href", "https://github.com/Alvah999");

    await expect(footer.locator('a[href="/work"]')).toHaveCount(0);
    await expect(footer.locator(".plain-toggle")).toHaveCount(0);
  });

  test("320px keeps the HUD and footer inside the viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openExperience(page);
    await expect
      .poll(() => horizontalOverflow(page), { timeout: 10_000 })
      .toBeLessThanOrEqual(1);

    const footer = page.locator(".site-footer");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeInViewport();
    await expect(footer.getByRole("link", { name: "Sketchbook" })).toBeVisible();
  });
});
