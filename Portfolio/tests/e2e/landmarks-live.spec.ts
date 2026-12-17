import { expect, test } from "@playwright/test";
import {
  EXPERIENCE_PATH,
  PLACES_TRIGGER,
  STAGE,
  openCapture,
  openPlaces,
  scrollToProgress,
  stubExternalProjects,
} from "./helpers";

/**
 * Landmark contracts after the Places menu became a project door.
 *
 * Six landmarks stay in the menu alongside ten garden/study objects, and every
 * landmark button announces `Open <name> project`. A live project opens in a
 * new tab without moving the village; the return chip restores the departure
 * offset. MEMENTOS, AKA OS and Virtual Gallery are not part of the public
 * kingdom and must never appear.
 *
 * No camera internals are inspected: progress is read from the public
 * `data-progress` attribute.
 */

type Landmark = { id: string; name: string; url: string };

const LANDMARKS: Landmark[] = [
  { id: "unana", name: "Унана", url: "https://alvah999.github.io/Unana/" },
  {
    id: "louve",
    name: "LOUVE",
    url: "https://alvah999.github.io/BeautyShopWeb/",
  },
  {
    id: "forma",
    name: "FORMA",
    url: "https://alvah999.github.io/vibecode-cofee-shop/",
  },
  {
    id: "monad",
    name: "MONAD",
    url: "https://alvah999.github.io/TravelAgencyWeb/",
  },
  {
    id: "solaris",
    name: "SOLARIS",
    url: "https://alvah999.github.io/Solaris-/",
  },
  {
    id: "talyn",
    name: "ТАЛЫН ТУУРАЙ",
    url: "https://alvah999.github.io/HorseRacingGame/",
  },
];

test.describe("landmark launches and live project links", () => {
  test("keeps six landmarks and ten objects, labelled as project doors", async ({
    page,
  }) => {
    await openCapture(page);
    await openPlaces(page);

    const panel = page.locator("#places-menu-panel");
    await expect(panel.locator("[data-place-item]")).toHaveCount(16);
    await expect(panel.getByRole("button", { name: /^Open .* project$/ })).toHaveCount(
      6,
    );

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
      panel.locator(
        '[data-place-id="mementos"], [data-place-id="aka-os"], [data-place-id="virtual-gallery"]',
      ),
    ).toHaveCount(0);
    await expect(panel.getByText(/AKA OS/i)).toHaveCount(0);
    await expect(panel.getByText(/Virtual Gallery/i)).toHaveCount(0);
    await expect(panel.getByText(/MEMENTOS/i)).toHaveCount(0);
  });

  test("every landmark opens its live site in a new tab", async ({
    page,
    context,
  }) => {
    await stubExternalProjects(page);
    await openCapture(page);

    for (const landmark of LANDMARKS) {
      await openPlaces(page);
      const popupPromise = page.waitForEvent("popup", { timeout: 10_000 });
      await page.locator(`[data-place-id="${landmark.id}"]`).click();
      const popup = await popupPromise;
      await popup.waitForLoadState("domcontentloaded");
      await expect(popup, `${landmark.name} popup`).toHaveURL(landmark.url);
      await popup.close();

      // The speech bubble also has a "Dismiss the greeting" control; scope to
      // the launch-notice chip's own Dismiss so strict mode stays unambiguous.
      const dismiss = page
        .getByTestId("return-to-village")
        .getByRole("button", { name: "Dismiss" });
      if (await dismiss.isVisible()) await dismiss.click();
    }

    // The kingdom tab never navigates away from the journey.
    await expect(page).toHaveURL(/\/(?:\?.*)?$/);
    expect(page.url()).toContain("quality=high");
  });

  test("opens a live landmark without moving the village", async ({
    page,
  }) => {
    await stubExternalProjects(page);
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
  }) => {
    await stubExternalProjects(page);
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
    // Stay inside the document's max scroll so Chrome does not clamp the jump.
    await page.evaluate((from) => {
      const html = document.documentElement;
      const max = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const target =
        from + 600 <= max ? from + 600 : Math.max(0, from - 600);
      html.style.scrollBehavior = "auto";
      window.scrollTo(0, target);
      html.style.scrollBehavior = "";
    }, departureScrollY);
    await expect
      .poll(async () =>
        Math.abs(
          (await page.evaluate(() => window.scrollY)) - departureScrollY,
        ),
      )
      .toBeGreaterThan(200);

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
    await expect(page.locator(PLACES_TRIGGER)).toBeFocused();
  });
});
