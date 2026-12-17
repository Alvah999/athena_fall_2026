import { expect, type Page } from "@playwright/test";

/**
 * Shared browser-level drivers for the KHUSLEN'S KINGDOM suite.
 *
 * Progress is always read through the public `data-progress` attribute; no
 * camera or scene internals are inspected. Capture mode settles the world at
 * an exact value, while `scrollToProgress` exercises the real scroll path a
 * visitor uses.
 */

export const STAGE = '[data-testid="journey-stage"]';
export const SCENE =
  '[data-testid="scene-canvas"], [data-testid="scene-fallback"]';
export const PLACES_TRIGGER = ".places-menu-trigger";
export const POI_PANEL = '[data-testid="poi-panel"]';

/** Path for the normal, damped experience (high quality for stable timings). */
export const EXPERIENCE_PATH = "/?quality=high";

/** Path that exposes `window.__journeySetProgress`. */
export const CAPTURE_PATH = "/?capture=1&quality=high";

export async function readProgress(page: Page): Promise<number> {
  return Number(await page.locator(STAGE).getAttribute("data-progress"));
}

export async function openExperience(
  page: Page,
  path: string = EXPERIENCE_PATH,
) {
  await page.goto(path);
  await expect(page.locator(STAGE)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(SCENE)).toHaveCount(1, { timeout: 20_000 });
  await page.evaluate(() => document.fonts.ready);
}

export async function openCapture(
  page: Page,
  path: string = CAPTURE_PATH,
) {
  await page.goto(path);
  await page.waitForFunction(
    () =>
      typeof (window as unknown as { __journeySetProgress?: unknown })
        .__journeySetProgress === "function",
    undefined,
    { timeout: 20_000 },
  );
  await expect(page.locator(STAGE)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(SCENE)).toHaveCount(1, { timeout: 20_000 });
  await page.evaluate(() => document.fonts.ready);
}

export async function setProgress(page: Page, value: number) {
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

export async function openPlaces(page: Page) {
  await page.locator(PLACES_TRIGGER).click();
  await expect(page.locator("#places-menu-panel")).toBeVisible();
}

/**
 * Scrolls the document itself to a progress value without reloading. Inline
 * `scroll-behavior: auto` overrides the stylesheet's smooth scrolling so the
 * position is applied in one frame.
 */
export async function scrollDocument(page: Page, target: number) {
  await page.evaluate(async (value) => {
    await document.fonts.ready;
    const track = document.querySelector(".journey");
    if (!(track instanceof HTMLElement)) throw new Error("journey missing");
    const top = track.getBoundingClientRect().top + window.scrollY;
    const total = Math.max(1, track.offsetHeight - window.innerHeight);
    const html = document.documentElement;
    const previous = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    // Chrome truncates fractional scroll offsets; at a chapter threshold that
    // lands just under (e.g. .7199 for .72) the previous chapter is announced.
    // Ceil like the experience's own scrollToProgress does.
    window.scrollTo(0, Math.ceil(top + total * value));
    html.style.scrollBehavior = previous;
  }, target);

  // The visible progress is damped; wait for it to reach the scroll position.
  await expect
    .poll(() => readProgress(page), { timeout: 15_000 })
    .toBeGreaterThan(target - 0.03);
  await expect
    .poll(() => readProgress(page), { timeout: 15_000 })
    .toBeLessThan(target + 0.03);
}

export async function scrollToProgress(page: Page, target: number) {
  await openExperience(page);
  await scrollDocument(page, target);
}

/** True when no element can force horizontal scrolling. */
export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
}

/**
 * Stubs the public GitHub Pages host so popup tests never reach the network.
 * Only the URL is asserted; the body is a local placeholder.
 */
export async function stubExternalProjects(page: Page) {
  await page.context().route("https://alvah999.github.io/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!doctype html><title>Stubbed live project</title><h1>Stubbed live project</h1>",
    });
  });
}
