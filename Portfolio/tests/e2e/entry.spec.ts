import { expect, test } from "@playwright/test";

test.describe("entry", () => {
  test("the immersive experience lives at /", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByTestId("journey-stage")).toBeVisible();
    await expect(page.locator(".journey-wordmark")).toHaveText(
      "Beyond the Sketchbook",
    );
    await expect(
      page.getByRole("heading", { level: 1, name: "The sketchbook" }),
    ).toBeAttached();
    await expect(page.getByTestId("journey-stage")).toHaveAttribute(
      "data-progress",
      "0.0000",
    );
    await expect(
      page.locator('[data-testid="scene-canvas"], [data-testid="scene-fallback"]'),
    ).toHaveCount(1, { timeout: 15_000 });
  });

  test("/sketchbook remains a working alias", async ({ page }) => {
    await page.goto("/sketchbook");

    await expect(page.getByTestId("journey-stage")).toBeVisible();
    await expect(page.locator(".journey-wordmark")).toBeVisible();
  });

  test("does not overflow horizontally", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
