import { expect, test } from "@playwright/test";
import {
  EXPERIENCE_PATH,
  STAGE,
  horizontalOverflow,
  openExperience,
  readProgress,
} from "./helpers";

/**
 * HUD contract for KHUSLEN'S KINGDOM.
 *
 * Chrome is deliberately minimal: title, Chapters, Places, sound, scroll cue
 * and Replay. Compass, previous/next arrows, fixed dialogue cards and plain
 * toggles stay gone.
 */

const CHAPTER_COUNT = 13;

test.describe("journey HUD", () => {
  test("the chapter index lists thirteen chapters and marks exactly one current", async ({
    page,
  }) => {
    await openExperience(page);
    await page.locator(".chapter-jump > summary").click();

    const nav = page.getByRole("navigation", { name: "Journey chapters" });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole("button")).toHaveCount(CHAPTER_COUNT);
    await expect(nav.locator('[aria-current="step"]')).toHaveCount(1);
    await expect(
      nav.locator('[aria-current="step"]'),
    ).toContainText("The book on the desk");

    await expect(nav.getByRole("button").first()).toContainText(
      "The book on the desk",
    );
    await expect(nav.getByRole("button").last()).toContainText(
      "The book closes",
    );
  });

  test("choosing a chapter scrolls to its beat", async ({ page }) => {
    await openExperience(page);
    await page.locator(".chapter-jump > summary").click();
    await page
      .getByRole("navigation", { name: "Journey chapters" })
      .getByRole("button", { name: /Cottage and garden/ })
      .click();

    await expect
      .poll(() => readProgress(page), { timeout: 15_000 })
      .toBeGreaterThan(0.69);
    await expect
      .poll(() => readProgress(page), { timeout: 15_000 })
      .toBeLessThan(0.76);
    await expect(page.locator(".chapter-jump")).not.toHaveAttribute("open", "");
  });

  test("Replay returns the journey to the first page", async ({ page }) => {
    await openExperience(page);
    // Replay is only mounted at the fold-close / farewell beat (p >= .95).
    await page.evaluate(() => {
      const track = document.querySelector(".journey");
      if (!(track instanceof HTMLElement)) throw new Error("journey missing");
      const top = track.getBoundingClientRect().top + window.scrollY;
      const total = Math.max(1, track.offsetHeight - window.innerHeight);
      window.scrollTo(0, top + total * 0.97);
    });
    await expect
      .poll(() => readProgress(page), { timeout: 15_000 })
      .toBeGreaterThan(0.94);
    await expect(page.getByRole("button", { name: "Replay" })).toBeVisible();

    await page.getByRole("button", { name: "Replay" }).click();
    await expect
      .poll(() => readProgress(page), { timeout: 15_000 })
      .toBeLessThanOrEqual(0.02);
  });

  test("the old navigation controls are absent", async ({ page }) => {
    await openExperience(page);
    await expect(page.locator(".journey-arrow")).toHaveCount(0);
    await expect(page.locator(".compass")).toHaveCount(0);
    await expect(page.locator(".plain-toggle")).toHaveCount(0);
    await expect(page.locator('[data-testid="chapter-copy"]')).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Previous chapter|Next chapter/ }),
    ).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Skip to MEMENTOS/i }))
      .toHaveCount(0);
  });

  test("at 320px the HUD controls stay inside the viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(EXPERIENCE_PATH);
    await expect(page.locator(STAGE)).toBeVisible({ timeout: 20_000 });
    await expect
      .poll(() => horizontalOverflow(page), { timeout: 10_000 })
      .toBeLessThanOrEqual(1);

    const controls = [
      ".journey-wordmark",
      ".chapter-jump > summary",
      ".places-menu-trigger",
      ".sound-toggle",
    ];
    for (const selector of controls) {
      const box = await page.locator(selector).boundingBox();
      expect(box, `${selector} should render`).not.toBeNull();
      if (!box) continue;
      expect(box.x, selector).toBeGreaterThanOrEqual(0);
      expect(box.y, selector).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, selector).toBeLessThanOrEqual(321);
      expect(box.y + box.height, selector).toBeLessThanOrEqual(641);
    }
  });
});
