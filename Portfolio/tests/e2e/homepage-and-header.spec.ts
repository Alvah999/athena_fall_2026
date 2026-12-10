import { expect, test, type Page } from "@playwright/test";

/**
 * Homepage and global-chrome contracts for the simplification pass.
 *
 * `/` and `/sketchbook` must both be the scroll journey, the global header is
 * a wordmark only (no nav, no Work link, no plain toggle), and the journey HUD
 * no longer carries a project-index shortcut or a plain-mode control. Plain
 * mode lives in the footer, which stays reachable at 320px.
 *
 * The header is intentionally CSS-hidden while the journey is mounted; DOM
 * simplicity is asserted on both routes, while visible-on-inner-page
 * behaviour is asserted on `/work`.
 */

const STAGE = '[data-testid="journey-stage"]';
const SCENE = '[data-testid="scene-canvas"], [data-testid="scene-fallback"]';

async function waitForJourney(page: Page) {
  await expect(page.locator(STAGE)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(SCENE)).toHaveCount(1, { timeout: 20_000 });
  await expect(
    page.getByRole("heading", { level: 1, name: "The sketchbook" }),
  ).toBeAttached();
}

test.describe("homepage and global header", () => {
  test("serves the sketchbook at / and its /sketchbook alias", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForJourney(page);
    await expect(page.locator(".journey-wordmark")).toHaveText(
      "Beyond the Sketchbook",
    );

    await page.goto("/sketchbook");
    await waitForJourney(page);
    await expect(page.locator(STAGE)).toHaveAttribute(
      "data-progress",
      "0.0000",
    );
  });

  test("the global header is a wordmark only", async ({ page }) => {
    await page.goto("/");
    const header = page.locator(".site-header");
    await expect(header).toHaveCount(1);
    await expect(header.locator(".wordmark")).toContainText("KHUSLEN");
    await expect(header).toBeHidden();

    await expect(header.locator("nav")).toHaveCount(0);
    await expect(header.locator('a[href="/work"]')).toHaveCount(0);
    await expect(header.locator(".plain-toggle")).toHaveCount(0);

    // The header is not CSS-hidden on an inner page, and it stays navless.
    await page.goto("/work");
    await expect(page.locator(".site-header")).toBeVisible();
    await expect(page.locator(".site-header .wordmark")).toContainText(
      "KHUSLEN",
    );
    await expect(page.locator(".site-header nav")).toHaveCount(0);
    await expect(page.locator('.site-header a[href="/work"]')).toHaveCount(0);
    await expect(page.locator(".site-header .plain-toggle")).toHaveCount(0);

    // The footer is the single navigation surface for these links, and it
    // carries the plain-mode control.
    const footer = page.locator(".site-footer");
    await expect(footer).toBeVisible();
    await expect(
      footer.getByRole("link", { name: "Work", exact: true }),
    ).toHaveAttribute("href", "/work");
    await expect(
      footer.getByRole("link", { name: "Sketchbook", exact: true }),
    ).toHaveAttribute("href", "/");
    await expect(
      footer.getByRole("link", { name: "GitHub", exact: true }),
    ).toHaveAttribute("href", "https://github.com/Alvah999");
    await expect(footer.locator(".plain-toggle")).toBeVisible();
  });

  test("the journey HUD has no project index or plain toggle", async ({
    page,
  }) => {
    await page.goto("/sketchbook");
    await expect(page.locator(STAGE)).toBeVisible({ timeout: 20_000 });

    const hud = page.locator(".journey-hud");
    await expect(hud).toBeVisible();
    await expect(hud.locator('a[href="/work"]')).toHaveCount(0);
    await expect(
      hud.getByRole("link", { name: /Project index/i }),
    ).toHaveCount(0);
    await expect(hud.locator(".plain-toggle")).toHaveCount(0);

    const footerToggle = page.locator(".site-footer .plain-toggle");
    await footerToggle.scrollIntoViewIfNeeded();
    await expect(footerToggle).toBeVisible();
    await expect(footerToggle).toBeInViewport();
  });

  test("320px has no horizontal overflow and a reachable footer toggle", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/");
    await expect(page.locator(STAGE)).toBeVisible({ timeout: 20_000 });

    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document.documentElement.scrollWidth - window.innerWidth,
          ),
        { timeout: 10_000 },
      )
      .toBeLessThanOrEqual(1);

    const footerToggle = page.locator(".site-footer .plain-toggle");
    await footerToggle.scrollIntoViewIfNeeded();
    await expect(footerToggle).toBeVisible();
    await expect(footerToggle).toBeInViewport();
    await expect(footerToggle).toBeEnabled();
    await expect(footerToggle).toHaveAccessibleName(/Plain version/i);
  });
});
