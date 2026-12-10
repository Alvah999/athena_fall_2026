import { expect, test, type Page } from "@playwright/test";

/**
 * Stable HUD contracts that are implemented today.
 *
 * Scope is deliberately narrow: ten-chapter jump, capture-hook progress,
 * endpoint control states, and 320px geometry. Focus-card, Places-menu and
 * garden/cottage dialog contracts live in focus.spec.ts.
 *
 * The chapter-jump target here is chapter 04 (threshold 0.35). Chapter 06
 * (0.52) is avoided because `scrollToProgress` rounds the requested pixel
 * scroll down on a 375x839 viewport (1396 / 2685 = 0.5199), leaving the active
 * chapter one behind. That is a recorded current-state defect, not a contract;
 * see docs/QA.md (D-1).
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

test.describe("journey HUD contracts", () => {
  test("capture hook settles endpoints and updates controls", async ({
    page,
  }) => {
    await openCapture(page);
    const stage = page.locator(STAGE);
    const compass = page.getByRole("img", { name: /Journey progress/ });
    const previous = page.getByRole("button", { name: "Previous chapter" });
    const next = page.getByRole("button", { name: "Next chapter" });
    const replay = page.getByRole("button", { name: "Open the book again" });

    await setProgress(page, 0);
    await expect(compass).toHaveAttribute(
      "aria-label",
      "Journey progress: 0 percent",
    );
    await expect(previous).toBeDisabled();
    await expect(next).toBeEnabled();
    await expect(replay).toHaveCount(0);
    await expect(page.locator('[data-testid="chapter-copy"]')).toContainText(
      "A lavender book, closed.",
    );

    await setProgress(page, 1);
    await expect(stage).toHaveAttribute("data-progress", "1.0000");
    await expect(compass).toHaveAttribute(
      "aria-label",
      "Journey progress: 100 percent",
    );
    await expect(previous).toBeEnabled();
    await expect(next).toBeDisabled();
    await expect(replay).toBeVisible();
    await expect(page.locator('[data-testid="chapter-copy"]')).toContainText(
      "Exactly where we started.",
    );

    // Returning to the start on the same page restores the opening controls.
    await setProgress(page, 0);
    await expect(previous).toBeDisabled();
    await expect(next).toBeEnabled();
    await expect(replay).toHaveCount(0);
  });

  test("chapter jump lists ten chapters and marks the active one", async ({
    page,
  }) => {
    await openCapture(page);
    await page.locator(".chapter-jump > summary").click();

    const nav = page.getByRole("navigation", { name: "Journey chapters" });
    await expect(nav).toBeVisible();
    const buttons = nav.getByRole("button");
    await expect(buttons).toHaveCount(10);
    await expect(nav.locator('[aria-current="step"]')).toHaveCount(1);
    await expect(
      nav.getByRole("button", { name: /A lavender book, closed/ }),
    ).toHaveAttribute("aria-current", "step");

    await nav
      .getByRole("button", { name: /MEMENTOS OS keeps the work in order/ })
      .click();

    await expect(page.locator('[data-testid="chapter-copy"]')).toContainText(
      "MEMENTOS OS keeps the work in order.",
      { timeout: 15_000 },
    );
    await expect
      .poll(
        async () =>
          Number(await page.locator(STAGE).getAttribute("data-progress")),
        { timeout: 15_000 },
      )
      .toBeCloseTo(0.35, 2);

    // Selecting a chapter closes the native disclosure, so the active button
    // is no longer exposed by role; query it in the DOM instead.
    const active = page.locator('.chapter-jump button[aria-current="step"]');
    await expect(active).toHaveCount(1);
    await expect(active).toContainText("MEMENTOS OS keeps the work in order.");
    await expect(active).toHaveAttribute("aria-current", "step");
  });

  test("320px viewport has no horizontal overflow and a contained HUD", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openCapture(page);
    await setProgress(page, 0.5);

    const geometry = await page.evaluate(() => {
      const width = window.innerWidth;
      const sels = [
        ".journey-wordmark",
        ".chapter-jump > summary",
        ".places-menu-trigger",
        ".compass",
        ".journey-controls",
        ".skip-link",
      ];
      const items = sels.map((selector) => {
        const el = document.querySelector(selector);
        if (!el) return { selector, missing: true };
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return {
          selector,
          missing: false,
          visible:
            rect.width > 0 &&
            rect.height > 0 &&
            style.visibility !== "hidden" &&
            style.display !== "none",
          left: rect.left,
          right: rect.right,
        };
      });
      return {
        width,
        overflow: document.documentElement.scrollWidth - width,
        items,
      };
    });

    expect(geometry.overflow).toBeLessThanOrEqual(1);
    for (const item of geometry.items) {
      expect(item.missing, `${item.selector} exists`).toBe(false);
      if (!item.missing) {
        expect(item.visible, `${item.selector} is visible`).toBe(true);
        expect(item.left, `${item.selector} left edge`).toBeGreaterThanOrEqual(
          -1,
        );
        expect(
          item.right,
          `${item.selector} right edge`,
        ).toBeLessThanOrEqual(geometry.width + 1);
      }
    }

    // Simplification contract: the HUD no longer carries a project-index
    // shortcut or a plain-mode toggle. Plain mode belongs to the footer.
    const hud = page.locator(".journey-hud");
    await expect(hud.locator('a[href="/work"]')).toHaveCount(0);
    await expect(hud.locator(".plain-toggle")).toHaveCount(0);

    const footerToggle = page.locator(".site-footer .plain-toggle");
    await footerToggle.scrollIntoViewIfNeeded();
    await expect(footerToggle).toBeVisible();
    await expect(footerToggle).toBeInViewport();
  });
});
