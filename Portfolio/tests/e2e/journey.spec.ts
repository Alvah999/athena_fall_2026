import { expect, test } from "@playwright/test";

test.describe("sketchbook journey", () => {
  test("mounts a scene or an honest fallback", async ({ page }) => {
    await page.goto("/sketchbook");

    await expect(page.getByTestId("journey-stage")).toBeVisible();
    await expect(
      page.locator('[data-testid="scene-canvas"], [data-testid="scene-fallback"]'),
    ).toHaveCount(1, { timeout: 15_000 });
  });

  test("scroll progress changes chapters and reaches MEMENTOS", async ({
    page,
  }) => {
    await page.goto("/sketchbook");

    const stage = page.getByTestId("journey-stage");
    await expect(stage).toHaveAttribute("data-progress", "0.0000");

    await page.evaluate(() => {
      const track = document.querySelector(".journey");
      if (!(track instanceof HTMLElement)) return;
      const top = track.getBoundingClientRect().top + window.scrollY;
      const total = track.offsetHeight - window.innerHeight;
      window.scrollTo(0, top + total * 0.72);
    });

    await expect
      .poll(async () => Number(await stage.getAttribute("data-progress")))
      .toBeGreaterThan(0.5);

    await expect(
      page.getByTestId("chapter-copy").getByRole("heading", {
        name: "I do have a life outside coding, you know.",
      }),
    ).toBeVisible();

    await page.getByRole("link", { name: /Skip to MEMENTOS/i }).click();
    await expect(page).toHaveURL(/#mementos$/);
    await expect(
      page.getByRole("heading", { level: 2, name: "MEMENTOS OS" }),
    ).toBeVisible();
  });
});
