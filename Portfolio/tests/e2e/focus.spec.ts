import { expect, test, type Page } from "@playwright/test";

/**
 * Places-menu and focus-card contracts for the garden/cottage objects.
 *
 * These cover the DOM path that is live today: the menu index, the modal
 * dialog opened from it, scroll locking, the focus chip, and focus
 * restoration. The last case uses a real document scroll rather than the
 * capture hook, because capture mode hid a regression where locking
 * `html{overflow:hidden}` collapsed the sticky stage and left a blank page.
 * They do not cover 3D hotspot picking, which has no stable browser-level
 * hook yet.
 */

const PLACES_TRIGGER = ".places-menu-trigger";
const POI_PANEL = '[data-testid="poi-panel"]';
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

async function openPlaces(page: Page) {
  await page.locator(PLACES_TRIGGER).click();
  await expect(page.locator("#places-menu-panel")).toBeVisible();
}

/**
 * Opens the normal experience and scrolls the document itself to a progress
 * value. Inline `scroll-behavior: auto` overrides the stylesheet's smooth
 * scrolling so the position is applied in one frame.
 */
async function scrollToProgress(page: Page, target: number) {
  await page.goto("/?quality=high");
  await page.waitForSelector('[data-testid="scene-canvas"] canvas', {
    timeout: 20_000,
  });
  await page.waitForSelector(STAGE, { timeout: 20_000 });
  await page.evaluate(async (value) => {
    await document.fonts.ready;
    const track = document.querySelector(".journey");
    if (!(track instanceof HTMLElement)) throw new Error("journey missing");
    const top = track.getBoundingClientRect().top + window.scrollY;
    const total = Math.max(1, track.offsetHeight - window.innerHeight);
    const html = document.documentElement;
    const previous = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, top + total * value);
    html.style.scrollBehavior = previous;
  }, target);

  // The visible progress is damped; wait for it to reach the scroll position.
  await expect
    .poll(
      async () => Number(await page.locator(STAGE).getAttribute("data-progress")),
      { timeout: 15_000 },
    )
    .toBeGreaterThan(target - 0.03);
  await expect
    .poll(
      async () => Number(await page.locator(STAGE).getAttribute("data-progress")),
      { timeout: 15_000 },
    )
    .toBeLessThan(target + 0.03);
}

test.describe("Places menu and object focus cards", () => {
  test("indexes seven landmarks and ten garden/cottage objects", async ({
    page,
  }) => {
    await openCapture(page);
    await openPlaces(page);

    const panel = page.locator("#places-menu-panel");
    await expect(panel.locator("[data-place-item]")).toHaveCount(17);
    await expect(panel.locator('[data-place-id^="garden-"]')).toHaveCount(5);
    await expect(panel.locator('[data-place-id^="studio-"]')).toHaveCount(5);
    await expect(
      panel.getByText("Garden and cottage", { exact: true }),
    ).toBeVisible();

    // The menu moves focus to its first item and supports End/arrow movement;
    // focusing an off-screen row must scroll it into the panel viewport.
    await expect(page.locator('[data-place-id="mementos"]')).toBeFocused();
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
        onTop: document.elementFromPoint(x, y)?.closest(".journey-focus-close")
          === element,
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

  test("every garden and cottage object is reachable by mouse and keyboard", async ({
    page,
  }) => {
    const poiIds = [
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

    await openCapture(page);

    // Mouse: open the index, click the object, close the card, repeat.
    for (const id of poiIds) {
      await openPlaces(page);
      await page.locator(`[data-place-id="${id}"]`).click();
      await expect(page.locator(`[data-testid="poi-panel"][data-poi="${id}"]`))
        .toHaveCount(1);
      await page.keyboard.press("Escape");
      await expect(page.locator(POI_PANEL)).toHaveCount(0);
    }

    // Keyboard: the first POI is the eighth item (seven landmarks precede it).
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
      expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight + 1);
      expect(metrics.lastTop).not.toBeNull();
      expect(metrics.lastBottom).not.toBeNull();
      if (metrics.lastTop !== null && metrics.lastBottom !== null) {
        expect(metrics.lastTop).toBeGreaterThanOrEqual(metrics.top);
        expect(metrics.lastBottom).toBeLessThanOrEqual(metrics.bottom);
      }
    }

    await expect(page.locator('[data-place-id="mementos"]')).toBeFocused();
    for (let step = 0; step < 7; step += 1) {
      await page.keyboard.press("ArrowDown");
    }
    for (const id of poiIds) {
      const item = page.locator(`[data-place-id="${id}"]`);
      await expect(item).toBeFocused();
      await expect(item).toBeInViewport();
      if (id !== poiIds[poiIds.length - 1]) {
        await page.keyboard.press("ArrowDown");
      }
    }
    // End must still land on the last object and keep it scrolled into view.
    await page.keyboard.press("End");
    await expect(page.locator('[data-place-id="studio-daybed"]')).toBeFocused();
    await expect(page.locator('[data-place-id="studio-daybed"]')).toBeInViewport();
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
              document.querySelector('[data-testid="journey-stage"]') as
                | HTMLElement
                | null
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
    expect(pinned.stage.top).toBeCloseTo(0, 0);
    expect(pinned.stage.left).toBeCloseTo(0, 0);
    expect(pinned.stage.right).toBeCloseTo(pinned.innerWidth, 0);
    expect(pinned.stage.bottom).toBeCloseTo(pinned.innerHeight, 0);
    expect(pinned.canvas.width).toBeGreaterThan(0);
    expect(pinned.canvas.height).toBeGreaterThan(0);
    expect(pinned.canvas.bottom).toBeGreaterThan(0);
    expect(pinned.canvas.top).toBeLessThan(pinned.innerHeight);

    // The modal pause freezes the document at the locked position. Opening the
    // lock can clamp scrollY by a couple of pixels when overflow/gutter engage
    // (seen on Pixel 7); the contract is that wheel input cannot move further.
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.style.overflow),
      )
      .toBe("hidden");
    const lockedScroll = await page.evaluate(() => window.scrollY);
    expect(Math.abs(lockedScroll - scrollBefore)).toBeLessThanOrEqual(4);
    await page.mouse.move(
      (viewport?.width ?? 800) / 2,
      (viewport?.height ?? 600) / 2,
    );
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(350);
    expect(await page.evaluate(() => window.scrollY)).toBe(lockedScroll);

    await page.keyboard.press("Escape");
    await expect(page.locator(POI_PANEL)).toHaveCount(0);
    await expect(page.locator(PLACES_TRIGGER)).toBeFocused();
    // After unlock the original pre-focus offset is restored (full scroll range).
    await expect
      .poll(async () => {
        const y = await page.evaluate(() => window.scrollY);
        return Math.abs(y - scrollBefore) <= 4 ? scrollBefore : y;
      })
      .toBe(scrollBefore);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (
              document.querySelector('[data-testid="journey-stage"]') as
                | HTMLElement
                | null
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
