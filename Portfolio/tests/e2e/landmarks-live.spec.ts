import {
  expect,
  test,
  type BrowserContext,
  type Page,
} from "@playwright/test";

/**
 * Landmark contracts after the Places menu became a project door.
 *
 * Seven landmarks stay in the menu alongside ten garden/cottage objects, but
 * landmark buttons now announce `Open <name> project`. A live project opens in
 * a new tab without moving the village; the return chip restores the departure
 * offset. MEMENTOS OS has no live site, so it opens its case study in this tab
 * and returns through the existing snapshot mechanism.
 *
 * No camera internals are inspected: progress is read from the public
 * `data-progress` attribute.
 */

const PLACES_TRIGGER = ".places-menu-trigger";
const STAGE = '[data-testid="journey-stage"]';
const SCENE = '[data-testid="scene-canvas"], [data-testid="scene-fallback"]';

type Landmark = { id: string; name: string };

const LANDMARKS: Landmark[] = [
  { id: "mementos", name: "MEMENTOS OS" },
  { id: "unana", name: "Унана" },
  { id: "louve", name: "LOUVE" },
  { id: "forma", name: "FORMA" },
  { id: "monad", name: "MONAD" },
  { id: "solaris", name: "SOLARIS" },
  { id: "talyn", name: "ТАЛЫН ТУУРАЙ" },
];

async function openCapture(page: Page) {
  await page.goto("/sketchbook?capture=1");
  await page.waitForFunction(
    () =>
      typeof (window as unknown as { __journeySetProgress?: unknown })
        .__journeySetProgress === "function",
    undefined,
    { timeout: 20_000 },
  );
  await page.waitForSelector(SCENE, { timeout: 20_000 });
}

async function openPlaces(page: Page) {
  await page.locator(PLACES_TRIGGER).click();
  await expect(page.locator("#places-menu-panel")).toBeVisible();
}

/**
 * Opens the normal experience and scrolls the document to a real progress
 * value, so departure/return assertions exercise the same path a visitor does.
 * Capture mode intentionally does not scroll the document.
 */
async function scrollToProgress(page: Page, target: number) {
  await page.goto("/sketchbook?quality=high");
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

async function stubExternalProject(context: BrowserContext) {
  await context.route("https://alvah999.github.io/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!doctype html><title>Stubbed live project</title><h1>Stubbed live project</h1>",
    });
  });
}

test.describe("landmark launches and live project links", () => {
  test("keeps seven landmarks and ten objects, labelled as project doors", async ({
    page,
  }) => {
    await openCapture(page);
    await openPlaces(page);

    const panel = page.locator("#places-menu-panel");
    await expect(panel.locator("[data-place-item]")).toHaveCount(17);

    for (const landmark of LANDMARKS) {
      await expect(
        panel.locator(`[data-place-id="${landmark.id}"]`),
      ).toHaveCount(1);
      await expect(
        panel.getByRole("button", {
          name: `Open ${landmark.name} project`,
          exact: true,
        }),
      ).toHaveCount(1);
    }

    // Deliberately absent from the public Places index.
    await expect(
      panel.locator('[data-place-id="aka-os"], [data-place-id="virtual-gallery"]'),
    ).toHaveCount(0);
    await expect(panel.getByText(/AKA OS/i)).toHaveCount(0);
    await expect(panel.getByText(/Virtual Gallery/i)).toHaveCount(0);
  });

  test("opens a live landmark in a new tab without moving the village", async ({
    page,
    context,
  }) => {
    await stubExternalProject(context);
    await openCapture(page);

    const beforeUrl = page.url();
    const beforeProgress = await page
      .locator(STAGE)
      .getAttribute("data-progress");

    await openPlaces(page);
    const popupPromise = page.waitForEvent("popup", { timeout: 10_000 });
    await page.locator('[data-place-id="unana"]').click();
    const popup = await popupPromise;

    await popup.waitForLoadState("domcontentloaded");
    await expect(popup).toHaveURL("https://alvah999.github.io/Unana/");
    await expect(page).toHaveURL(beforeUrl);
    await expect(page.locator(STAGE)).toHaveAttribute(
      "data-progress",
      beforeProgress ?? "",
    );
    await expect(page.getByTestId("return-to-village")).toBeVisible();

    await popup.close();
  });

  test("returns to the exact departure offset from the return chip", async ({
    page,
    context,
  }) => {
    await stubExternalProject(context);
    await scrollToProgress(page, 0.62);

    const departureScrollY = await page.evaluate(() => window.scrollY);
    const departureProgress = Number(
      await page.locator(STAGE).getAttribute("data-progress"),
    );
    expect(departureScrollY).toBeGreaterThan(0);
    expect(departureProgress).toBeGreaterThan(0.5);

    await openPlaces(page);
    const popupPromise = page.waitForEvent("popup", { timeout: 10_000 });
    await page.locator('[data-place-id="unana"]').click();
    const popup = await popupPromise;
    await popup.waitForLoadState("domcontentloaded");
    await popup.close();

    await expect(page.getByTestId("return-to-village")).toBeVisible();
    const returnButton = page.getByRole("button", {
      name: "Return to the village",
      exact: true,
    });
    await expect(returnButton).toBeVisible();

    // Move the village away from the saved offset while the notice is shown.
    await page.evaluate(() => {
      const html = document.documentElement;
      html.style.scrollBehavior = "auto";
      window.scrollTo(0, window.scrollY + 600);
      html.style.scrollBehavior = "";
    });
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(departureScrollY + 200);

    await returnButton.click();

    await expect(page.getByTestId("return-to-village")).toHaveCount(0);
    await expect
      .poll(
        async () =>
          Math.abs(
            (await page.evaluate(() => window.scrollY)) - departureScrollY,
          ),
        { timeout: 10_000 },
      )
      .toBeLessThanOrEqual(4);
    await expect
      .poll(
        async () =>
          Math.abs(
            Number(await page.locator(STAGE).getAttribute("data-progress")) -
              departureProgress,
          ),
        { timeout: 15_000 },
      )
      .toBeLessThanOrEqual(0.02);
  });

  test("opens MEMENTOS in this tab and restores the tab and scroll", async ({
    page,
    context,
  }) => {
    await scrollToProgress(page, 0.62);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    let openedPages = 0;
    const countPage = (candidate: Page) => {
      if (candidate !== page) openedPages += 1;
    };
    context.on("page", countPage);

    await openPlaces(page);
    await page.locator('[data-place-id="mementos"]').click();

    await expect(page).toHaveURL(/\/work\/mementos-os\?from=project$/, {
      timeout: 15_000,
    });
    expect(openedPages, "MEMENTOS opens in this tab").toBe(0);
    context.off("page", countPage);

    await expect(
      page.getByRole("heading", { level: 1, name: "MEMENTOS OS" }),
    ).toBeVisible();

    const back = page
      .getByRole("link", { name: /Back to the sketchbook/i })
      .first();
    await expect(back).toHaveAttribute(
      "href",
      "/sketchbook?tab=project#mementos",
    );
    await back.click();

    await expect(page).toHaveURL(/\/sketchbook\?tab=project#mementos$/);
    await expect(
      page.getByRole("tab", { name: "Project" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
  });
});
