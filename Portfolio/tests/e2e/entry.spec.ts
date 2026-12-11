import { expect, test, type Page } from "@playwright/test";
import {
  EXPERIENCE_PATH,
  SCENE,
  STAGE,
  horizontalOverflow,
  openExperience,
} from "./helpers";

/**
 * Entry contract for KHUSLEN'S KINGDOM.
 *
 * `/` and `/sketchbook` are the same single-canvas scroll journey. The Round 3
 * removals are asserted as absences: no MEMENTOS, no Work, no plain version,
 * no skip-to-MEMENTOS, no previous/next arrows and no conventional dialogue
 * cards.
 */

/** Text visible to a sighted visitor, ignoring script payloads and hidden DOM. */
async function visibleText(page: Page): Promise<string> {
  return page.evaluate(() => {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          if (parent.closest("script, style, noscript")) {
            return NodeFilter.FILTER_REJECT;
          }
          const style = getComputedStyle(parent);
          if (style.display === "none" || style.visibility === "hidden") {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      },
    );
    const parts: string[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      parts.push(node.textContent ?? "");
    }
    return parts.join(" ");
  });
}

test.describe("entry", () => {
  test("the kingdom lives at / and /sketchbook", async ({ page }) => {
    await openExperience(page);

    await expect(page.locator(STAGE)).toHaveAttribute(
      "data-progress",
      "0.0000",
    );
    await expect(page.locator(".journey-wordmark")).toHaveText(
      "KHUSLEN'S KINGDOM",
    );

    // The single accessible page heading is the visually-hidden kingdom name;
    // the no-JS written story is display:none in the DOM.
    const headings = page.getByRole("heading", { level: 1 });
    await expect(headings).toHaveCount(1);
    await expect(headings).toHaveText("KHUSLEN'S KINGDOM");

    // Exactly one scene layer: canvas or the honest fallback, never both.
    await expect(page.locator(SCENE)).toHaveCount(1);

    await page.goto("/sketchbook");
    await expect(page.locator(STAGE)).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".journey-wordmark")).toHaveText(
      "KHUSLEN'S KINGDOM",
    );
  });

  test("the removed surfaces are gone", async ({ page }) => {
    await openExperience(page);

    await expect(page.locator(".journey-arrow")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Previous chapter|Next chapter/ }),
    ).toHaveCount(0);
    await expect(page.locator(".plain-toggle")).toHaveCount(0);
    await expect(page.locator('[data-testid="chapter-copy"]')).toHaveCount(0);

    const text = await visibleText(page);
    expect(text).not.toMatch(/skip to mementos/i);
    expect(text).not.toMatch(/mementos/i);
    expect(text).not.toMatch(/story in words/i);
    expect(text).not.toMatch(/plain version/i);
    expect(text).not.toMatch(/virtual gallery/i);
    expect(text).not.toMatch(/aka os/i);
  });

  test("the page does not overflow horizontally", async ({ page }) => {
    await openExperience(page);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
  });

  test("the journey keeps its own scroll length", async ({ page }) => {
    await openExperience(page);
    const ratio = await page.evaluate(() => {
      const track = document.querySelector(".journey");
      if (!(track instanceof HTMLElement)) return 0;
      return track.offsetHeight / window.innerHeight;
    });
    // 520vh scroll track: long enough for twelve chapters, short enough to
    // reach the campfire with normal scrolling.
    expect(ratio).toBeGreaterThan(4);
    expect(ratio).toBeLessThan(6);
  });
});
