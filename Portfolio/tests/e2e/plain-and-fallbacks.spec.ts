import { expect, test, type Page } from "@playwright/test";

const BASE_URL = "http://127.0.0.1:3100";

async function openMobileMenuIfNeeded(page: Page) {
  const menu = page.locator(".mobile-menu");
  if (await menu.isVisible()) {
    await menu.locator("summary").click();
  }
}

test.describe("plain mode and fallbacks", () => {
  test("the toggle persists a plain version", async ({ page }) => {
    await page.goto("/");
    await openMobileMenuIfNeeded(page);
    await page.locator(".plain-toggle:visible").click();

    await expect(page.locator(".plain-banner")).toBeVisible();

    const cookie = await page
      .context()
      .cookies(BASE_URL);
    expect(cookie.find((item) => item.name === "kh_plain")?.value).toBe("1");

    await page.goto("/sketchbook");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /The story, with the motion turned down/i,
      }),
    ).toBeVisible();
    await expect(page.locator(".journey")).toHaveCount(0);
  });

  test("a stored plain preference renders the static story", async ({
    page,
    context,
  }) => {
    await context.addCookies([
      { name: "kh_plain", value: "1", url: BASE_URL },
    ]);
    await page.goto("/sketchbook");

    await expect(page.locator(".plain-banner")).toContainText(
      /Plain version is on/i,
    );
    await expect(page.locator(".static-chapters li")).toHaveCount(10);
    await expect(
      page.getByRole("heading", { level: 2, name: "MEMENTOS OS" }),
    ).toBeVisible();
  });

  test("WebGL failure shows the flat fallback, not a crash", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        ...args: Parameters<typeof original>
      ) {
        const type = args[0];
        if (typeof type === "string" && type.includes("webgl")) {
          return null;
        }
        return original.apply(this, args);
      } as typeof original;
    });

    await page.goto("/sketchbook");

    await expect(page.getByTestId("scene-fallback")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("scene-fallback")).toContainText(
      "cannot show WebGL",
    );
    await expect(page.locator(".static-chapters li")).toHaveCount(10);
  });

  test("no JavaScript still exposes the story and tab links", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${BASE_URL}/sketchbook`);

    await expect(page.locator(".journey")).toBeHidden();
    await expect(page.locator(".static-chapters li")).toHaveCount(10);

    const personTab = page.getByRole("tab", { name: "Person" });
    await expect(personTab).toHaveAttribute(
      "href",
      "?tab=person#mementos",
    );
    await personTab.click();

    await expect(page).toHaveURL(/tab=person#mementos$/);
    await expect(page.locator("#panel-person")).toBeVisible();
    await expect(page.locator("#panel-project")).toBeHidden();

    await context.close();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("renders the written journey instead of the 3D scene", async ({
    page,
  }) => {
    await page.goto("/sketchbook");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /The story, with the motion turned down/i,
      }),
    ).toBeVisible();
    await expect(page.locator(".notice")).toContainText(/Reduced motion is on/i);
    await expect(page.locator(".journey")).toHaveCount(0);
    await expect(page.locator(".static-chapters li")).toHaveCount(10);
  });
});
