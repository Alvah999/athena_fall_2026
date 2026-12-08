import { expect, test } from "@playwright/test";

test.describe("cover", () => {
  test("introduces the sketchbook and its destinations", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /A small guide, a lavender book/i,
      }),
    ).toBeVisible();
    await expect(page.locator(".book-note")).toHaveText(
      "hello from Mini K",
    );
    await expect(
      page.getByRole("link", { name: /Open the sketchbook/i }),
    ).toHaveAttribute("href", "/sketchbook");
    await expect(
      page.getByRole("link", { name: /View project index/i }),
    ).toHaveAttribute("href", "/work");
    await expect(page.locator(".cover-footnote")).toContainText(
      "Prototype for review",
    );
  });

  test("does not overflow horizontally", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
