import { expect, test } from "@playwright/test";

/**
 * The automatic fallbacks that keep the story readable when the cinematic
 * journey cannot run: reduced motion, missing WebGL and JavaScript disabled.
 *
 * Plain mode is no longer offered as a visible control; the reduced-motion
 * branch shares the same written journey, so it is covered here through the
 * setting a visitor can actually rely on.
 */

const BASE_URL = "http://127.0.0.1:3100";

const STATIC_CHAPTERS = ".static-chapters li";
const PROJECT_DOORS = ".static-project-doors li";

test.describe("fallbacks", () => {
  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("renders the written journey instead of the 3D scene", async ({
      page,
    }) => {
      await page.goto(`${BASE_URL}/`);

      const heading = page.getByRole("heading", {
        level: 1,
        name: "The story, with the motion turned down.",
      });
      await expect(heading).toBeVisible({ timeout: 20_000 });
      await expect(page.locator(".notice")).toContainText(
        "Reduced motion is on. The 3D scene and scroll animation are paused; the written story is below.",
      );
      await expect(page.locator(".journey")).toHaveCount(0);
      await expect(page.locator(STATIC_CHAPTERS)).toHaveCount(13);
      await expect(page.locator(PROJECT_DOORS)).toHaveCount(6);
      await expect(
        page.getByRole("heading", { level: 3, name: "Hilltop campfire" }),
      ).toBeVisible();
    });
  });

  test("a missing WebGL context shows the flat fallback, not a crash", async ({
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

    await page.goto(`${BASE_URL}/`);

    const fallback = page.getByTestId("scene-fallback");
    await expect(fallback).toBeVisible({ timeout: 20_000 });
    await expect(fallback).toContainText("cannot show WebGL");
    // The journey shell and its chapter navigation survive the missing scene.
    await expect(page.locator(".journey-hud")).toBeVisible();
    await expect(page.locator(".chapter-jump > summary")).toBeVisible();
    // The no-JS written journey is server-rendered for crawlers and the
    // <noscript> branch, but with JavaScript running it must stay hidden.
    await expect(page.locator(PROJECT_DOORS).first()).toBeHidden();
  });

  test("no JavaScript still exposes the written story and project doors", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${BASE_URL}/`);

    await expect(page.locator(".journey")).toBeHidden();
    await expect(page.locator(".nojs-static")).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "The written story." }),
    ).toBeVisible();
    await expect(page.locator(".notice")).toContainText(
      "JavaScript is off. The animated journey cannot run, so the chapters and project doors are here in words.",
    );
    await expect(page.locator(STATIC_CHAPTERS)).toHaveCount(13);
    await expect(page.locator(PROJECT_DOORS)).toHaveCount(6);

    const unana = page.getByRole("link", { name: "Унана ↗" });
    await expect(unana).toHaveAttribute(
      "href",
      "https://alvah999.github.io/Unana/",
    );
    await expect(unana).toHaveAttribute("target", "_blank");

    await context.close();
  });
});
