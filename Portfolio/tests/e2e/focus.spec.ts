import { expect, test, type Page } from "@playwright/test";
import {
  PLACES_TRIGGER,
  POI_PANEL,
  STAGE,
  openCapture,
  openPlaces,
  scrollToProgress,
} from "./helpers";

/**
 * Places-menu and focus-card contracts for the garden and study objects.
 *
 * These cover the DOM path: the menu index (six project landmarks followed by
 * ten objects), the dialog opened from it, scroll locking, the focus chip and
 * focus restoration. The last case uses a real document scroll rather than the
 * capture hook, because capture mode hid a regression where locking
 * `html{overflow:hidden}` collapsed the sticky stage and left a blank page.
 * They do not cover 3D hotspot picking, which has no stable browser-level hook
 * yet.
 */

const POI_IDS = [
  "garden-chess",
  "garden-library",
  "garden-music",
  "garden-stream",
  "garden-flowers",
  "studio-desk",
  "studio-window",
  "studio-globe",
  "studio-shelf",
  "studio-daybed",
];

const LANDMARK_COUNT = 6;

test.describe("Places menu and object focus cards", () => {
  test("indexes six landmarks and ten garden/study objects", async ({
    page,
  }) => {
    await openCapture(page);
    await openPlaces(page);

    const panel = page.locator("#places-menu-panel");
    await expect(panel.locator("[data-place-item]")).toHaveCount(16);
    await expect(panel.locator("[data-place-id^=\"garden-\"]")).toHaveCount(5);
    await expect(panel.locator("[data-place-id^=\"studio-\"]")).toHaveCount(5);
    await expect(
      panel.getByText("Garden and study", { exact: true }),
    ).toBeVisible();
    await expect(panel.getByText("MEMENTOS", { exact: true })).toHaveCount(0);

    // The menu moves focus to its first item and supports End/arrow movement;
    // focusing an off-screen row must scroll it into the panel viewport.
    await expect(page.locator('[data-place-id="unana"]')).toBeFocused();
    await page.keyboard.press("End");
    const last = page.locator('[data-place-id="studio-daybed"]');
    await expect(last).toBeFocused();
    await expect(last).toBeInViewport();
  });

  test("object dialog locks scroll, shows the chip, and restores focus", async ({
    page,
  }) => {
    await openCapture(page);
    await openPlaces(page);

    await page.locator('[data-place-id="garden-chess"]').click();

    const dialog = page.getByRole("dialog", { name: "The Unfinished Match" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("data-poi", "garden-chess");
    await expect(page.locator(POI_PANEL)).toHaveCount(1);
    await expect(
      dialog.getByRole("heading", { name: "The Unfinished Match" }),
    ).toBeVisible();
    await expect(dialog).toContainText("In the garden");
    await expect(page.locator(".journey-focus-chip")).toContainText(
      "Focus card: The Unfinished Match",
    );

    // The modal pause must freeze document scrolling and remember the exact
    // position; capture mode starts at p=0, so the baseline is 0.
    const scrollBefore = await page.evaluate(() => window.scrollY);
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.style.overflow),
      )
      .toBe("hidden");
    const viewport = page.viewportSize();
    await page.mouse.move(
      (viewport?.width ?? 800) / 2,
      (viewport?.height ?? 600) / 2,
    );
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(350);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);

    await page.keyboard.press("Escape");
    await expect(page.locator(POI_PANEL)).toHaveCount(0);
    await expect(page.locator(PLACES_TRIGGER)).toBeFocused();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.style.overflow),
      )
      .not.toBe("hidden");
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
  });

  test("study objects are labelled as part of the study", async ({ page }) => {
    await openCapture(page);
    await openPlaces(page);
    await page.locator('[data-place-id="studio-desk"]').click();

    const dialog = page.getByRole("dialog", { name: "The Idea Desk" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("In the study");
    await expect(dialog).not.toContainText("cottage");
    await expect(page.locator(".journey-focus-chip")).toContainText(
      "Focus card: The Idea Desk",
    );
  });

  test("the focus chip's close control sits above the scrim and closes the card", async ({
    page,
  }) => {
    await openCapture(page);
    await openPlaces(page);
    await page.locator('[data-place-id="garden-chess"]').click();
    await expect(page.locator(POI_PANEL)).toHaveCount(1);

    // Regression: the chip lived inside .journey-hud, whose z-index made the
    // scrim paint over it, so the close button could not be clicked at all.
    const close = page.locator(".journey-focus-close");
    await expect(close).toBeVisible();
    const hit = await close.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      return {
        onTop:
          document.elementFromPoint(x, y)?.closest(".journey-focus-close") ===
          element,
        inside:
          rect.top >= 0 &&
          rect.left >= 0 &&
          rect.right <= window.innerWidth &&
          rect.bottom <= window.innerHeight,
      };
    });
    expect(hit.inside).toBe(true);
    expect(hit.onTop).toBe(true);

    await close.click({ timeout: 5_000 });
    await expect(page.locator(POI_PANEL)).toHaveCount(0);
    await expect(page.locator(".journey-focus-chip")).toHaveCount(0);
    await expect(page.locator(PLACES_TRIGGER)).toBeFocused();
  });

  test("every garden and study object is reachable by mouse and keyboard", async ({
    page,
  }) => {
    await openCapture(page);

    // Mouse: open the index, click the object, close the card, repeat.
    for (const id of POI_IDS) {
      await openPlaces(page);
      await page.locator(`[data-place-id="${id}"]`).click();
      await expect(
        page.locator(`[data-testid="poi-panel"][data-poi="${id}"]`),
      ).toHaveCount(1);
      await page.keyboard.press("Escape");
      await expect(page.locator(POI_PANEL)).toHaveCount(0);
    }

    // Keyboard: the first object follows the six landmark rows.
    await openPlaces(page);

    // At desktop widths the panel must show the whole index without clipping
    // or internal scrolling; on phones it is allowed to scroll.
    if ((page.viewportSize()?.width ?? 0) >= 900) {
      const metrics = await page
        .locator("#places-menu-panel")
        .evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const last = element
            .querySelector('[data-place-id="studio-daybed"]')
            ?.getBoundingClientRect();
          return {
            top: rect.top,
            bottom: rect.bottom,
            left: rect.left,
            right: rect.right,
            scrollHeight: element.scrollHeight,
            clientHeight: element.clientHeight,
            lastTop: last?.top ?? null,
            lastBottom: last?.bottom ?? null,
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight,
          };
        });
      expect(metrics.left).toBeGreaterThanOrEqual(0);
      expect(metrics.right).toBeLessThanOrEqual(metrics.viewportWidth);
      expect(metrics.top).toBeGreaterThanOrEqual(0);
      expect(metrics.bottom).toBeLessThanOrEqual(metrics.viewportHeight);
      expect(metrics.scrollHeight).toBeLessThanOrEqual(
        metrics.clientHeight + 1,
      );
      expect(metrics.lastTop).not.toBeNull();
      expect(metrics.lastBottom).not.toBeNull();
      if (metrics.lastTop !== null && metrics.lastBottom !== null) {
        expect(metrics.lastTop).toBeGreaterThanOrEqual(metrics.top);
        expect(metrics.lastBottom).toBeLessThanOrEqual(metrics.bottom);
      }
    }

    await expect(page.locator('[data-place-id="unana"]')).toBeFocused();
    for (let step = 0; step < LANDMARK_COUNT; step += 1) {
      await page.keyboard.press("ArrowDown");
    }
    for (const id of POI_IDS) {
      const item = page.locator(`[data-place-id="${id}"]`);
      await expect(item).toBeFocused();
      await expect(item).toBeInViewport();
      if (id !== POI_IDS[POI_IDS.length - 1]) {
        await page.keyboard.press("ArrowDown");
      }
    }
    // End must still land on the last object and keep it scrolled into view.
    await page.keyboard.press("End");
    await expect(page.locator('[data-place-id="studio-daybed"]')).toBeFocused();
    await expect(
      page.locator('[data-place-id="studio-daybed"]'),
    ).toBeInViewport();
  });

  test("real-scroll focus pins the world and restores the exact position", async ({
    page,
  }) => {
    await scrollToProgress(page, 0.62);
    const scrollBefore = await page.evaluate(() => window.scrollY);
    expect(scrollBefore).toBeGreaterThan(0);

    await openPlaces(page);
    await page.locator('[data-place-id="garden-chess"]').click();
    const dialog = page.getByRole("dialog", { name: "The Unfinished Match" });
    await expect(dialog).toBeVisible();

    // Locking html overflow used to collapse the sticky stage behind the card.
    // The fix pins the stage to the viewport for the lifetime of the modal.
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (
              document.querySelector(
                '[data-testid="journey-stage"]',
              ) as HTMLElement | null
            )?.style.position ?? null,
        ),
      )
      .toBe("fixed");

    const viewport = page.viewportSize();
    const pinned = await page.evaluate(() => {
      const stage = document.querySelector('[data-testid="journey-stage"]');
      const canvas = document.querySelector(
        '[data-testid="scene-canvas"] canvas',
      );
      if (!(stage instanceof HTMLElement) || !(canvas instanceof HTMLElement)) {
        return null;
      }
      const stageRect = stage.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      return {
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        stage: {
          top: stageRect.top,
          left: stageRect.left,
          right: stageRect.right,
          bottom: stageRect.bottom,
        },
        canvas: {
          width: canvasRect.width,
          height: canvasRect.height,
          top: canvasRect.top,
          bottom: canvasRect.bottom,
        },
      };
    });
    expect(pinned).not.toBeNull();
    if (!pinned) throw new Error("stage or canvas missing");
    // Allow a scrollbar-gutter / device-chrome tolerance; the stage must still
    // cover the viewport for the focus pin to hold the world in place.
    expect(Math.abs(pinned.stage.top)).toBeLessThanOrEqual(2);
    expect(Math.abs(pinned.stage.left)).toBeLessThanOrEqual(2);
    expect(Math.abs(pinned.stage.right - pinned.innerWidth)).toBeLessThanOrEqual(
      24,
    );
    expect(
      Math.abs(pinned.stage.bottom - pinned.innerHeight),
    ).toBeLessThanOrEqual(24);
    expect(pinned.canvas.width).toBeGreaterThan(0);
    expect(pinned.canvas.height).toBeGreaterThan(0);
    expect(pinned.canvas.bottom).toBeGreaterThan(0);
    expect(pinned.canvas.top).toBeLessThan(pinned.innerHeight);

    // The modal pause freezes the document at the remembered position.
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.style.overflow),
      )
      .toBe("hidden");
    await page.mouse.move(
      (viewport?.width ?? 800) / 2,
      (viewport?.height ?? 600) / 2,
    );
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(350);
    expect(
      Math.abs((await page.evaluate(() => window.scrollY)) - scrollBefore),
    ).toBeLessThanOrEqual(4);

    await page.keyboard.press("Escape");
    await expect(page.locator(POI_PANEL)).toHaveCount(0);
    await expect(page.locator(PLACES_TRIGGER)).toBeFocused();
    await expect
      .poll(async () =>
        Math.abs(
          (await page.evaluate(() => window.scrollY)) - scrollBefore,
        ),
      )
      .toBeLessThanOrEqual(4);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (
              document.querySelector(
                '[data-testid="journey-stage"]',
              ) as HTMLElement | null
            )?.style.position ?? null,
        ),
      )
      .not.toBe("fixed");
    expect(
      await page.evaluate(() => {
        const canvas = document.querySelector(
          '[data-testid="scene-canvas"] canvas',
        );
        return canvas instanceof HTMLElement
          ? canvas.getBoundingClientRect().height
          : 0;
      }),
    ).toBeGreaterThan(0);
  });
});
