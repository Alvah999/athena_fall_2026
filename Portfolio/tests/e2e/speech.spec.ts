import { expect, test } from "@playwright/test";
import { openCapture, openExperience, setProgress } from "./helpers";

/**
 * The speech bubble replaces the old fixed dialogue card.
 *
 * In the bedroom it carries the optional name conversation; from the kingdom
 * onward it speaks the current chapter's line above the walking character.
 * The name is optional, session-scoped and never required to continue.
 */

const NAME_KEY = "kh_name_v1";

test.describe("speech bubble", () => {
  test("opens with Mini KHUSLEN's greeting and the optional name form", async ({
    page,
  }) => {
    await openExperience(page);

    const layer = page.locator(".speech-layer");
    await expect(layer).toHaveAttribute("data-mode", "opening");
    await expect(layer).toBeVisible();

    const bubble = page.locator(".speech-bubble");
    await expect(bubble).toContainText(
      "Oh, a visitor? I wasn't expecting anyone today.",
      { timeout: 10_000 },
    );
    await expect(bubble.locator(".speech-speaker")).toHaveText("Mini KHUSLEN");

    const input = page.getByLabel("Your name (optional)");
    await expect(input).toBeVisible();
    await expect(input).toHaveAttribute("placeholder", "Visitor");
    await expect(input).not.toHaveAttribute("required", "");
    await expect(bubble).toContainText(
      "Kept only in this tab and forgotten when you close it.",
    );

    // The typed line is decorative; the full sentence is live text.
    await expect(bubble.locator(".speech-line")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(bubble.locator('[aria-live="polite"]')).toHaveText(
      "Oh, a visitor? I wasn't expecting anyone today.",
    );
  });

  test("a visitor may continue without a name", async ({ page }) => {
    await openExperience(page);

    await page
      .getByRole("button", { name: "Continue without a name" })
      .click();
    await expect(page.locator(".speech-line")).toHaveText(
      "No name? Fine. I'll just call you Visitor.",
      { timeout: 10_000 },
    );
    // The form is gone and the session remembers no name.
    await expect(page.getByLabel("Your name (optional)")).toHaveCount(0);
    expect(
      await page.evaluate((key) => window.sessionStorage.getItem(key), NAME_KEY),
    ).toBeNull();
  });

  test("a given name is greeted once and kept only for this session", async ({
    page,
  }) => {
    await openExperience(page);

    const input = page.getByLabel("Your name (optional)");
    await input.fill("Ada");
    await page.getByRole("button", { name: "Continue", exact: true }).click();

    await expect(page.locator(".speech-line")).toHaveText(
      "Nice to meet you, Ada. Try to keep up.",
      { timeout: 10_000 },
    );
    await expect(page.locator(".speech-close")).toBeFocused();
    expect(
      await page.evaluate((key) => window.sessionStorage.getItem(key), NAME_KEY),
    ).toBe("Ada");

    // A returning visitor in the same tab is welcomed back, never re-asked.
    await page.reload();
    await expect(page.locator(".speech-layer")).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.locator(".speech-line")).toHaveText(
      "You came back. I noticed. Barely.",
      { timeout: 10_000 },
    );
    await expect(page.getByLabel("Your name (optional)")).toHaveCount(0);
  });

  test("an empty submission skips the name", async ({ page }) => {
    await openExperience(page);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.locator(".speech-line")).toHaveText(
      "No name? Fine. I'll just call you Visitor.",
      { timeout: 10_000 },
    );
    expect(
      await page.evaluate((key) => window.sessionStorage.getItem(key), NAME_KEY),
    ).toBeNull();
  });

  test("the greeting can be dismissed with the close control or Escape", async ({
    page,
  }) => {
    await openExperience(page);
    await expect(page.locator(".speech-layer")).toBeVisible();

    const close = page.getByRole("button", { name: "Dismiss the greeting" });
    await close.click();
    await expect(page.locator(".speech-layer")).toBeHidden();
    // Focus returns to a stable HUD control instead of the document body.
    await expect(page.locator(".chapter-jump > summary")).toBeFocused();

    await page.reload();
    await expect(page.locator(".speech-layer")).toBeVisible({
      timeout: 20_000,
    });
    await page.getByLabel("Your name (optional)").focus();
    await page.keyboard.press("Escape");
    await expect(page.locator(".speech-layer")).toBeHidden();
    await expect(page.locator(".chapter-jump > summary")).toBeFocused();
  });

  test("the opening conversation dissolves as the visitor scrolls on", async ({
    page,
  }) => {
    await openCapture(page);
    await expect(page.locator(".speech-layer")).toHaveAttribute(
      "data-mode",
      "opening",
    );

    // Capture mode is instant, so the full greeting is present immediately.
    await expect(page.locator(".speech-line")).toHaveText(
      "Oh, a visitor? I wasn't expecting anyone today.",
    );

    await setProgress(page, 0.13);
    await expect(page.locator(".speech-layer")).toBeHidden();

    await setProgress(page, 0.3);
    await expect(page.locator(".speech-layer")).toHaveAttribute(
      "data-mode",
      "journey",
    );
  });
});
