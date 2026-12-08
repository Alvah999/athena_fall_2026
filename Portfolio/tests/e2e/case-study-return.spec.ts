import { expect, test } from "@playwright/test";

test.describe("MEMENTOS case study", () => {
  test("returns to the tab the reader left", async ({ page }) => {
    await page.goto("/sketchbook?tab=person#mementos");

    await page
      .getByRole("link", { name: /Read case study/i })
      .click();

    await expect(page).toHaveURL(/\/work\/mementos-os\?from=person$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "MEMENTOS OS" }),
    ).toBeVisible();
    await expect(page.locator(".case-panel")).toContainText(
      "KHUSLEN, sole developer",
    );
    await expect(page.locator(".case-panel")).toContainText(
      "name to be confirmed (placeholder)",
    );

    const back = page
      .getByRole("link", { name: /Back to the sketchbook/i })
      .first();
    await expect(back).toHaveAttribute(
      "href",
      "/sketchbook?tab=person#mementos",
    );

    await back.click();

    await expect(page).toHaveURL(/\/sketchbook\?tab=person#mementos$/);
    await expect(
      page.getByRole("tab", { name: "Person" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
  });

  test("does not claim a shipped product", async ({ page }) => {
    await page.goto("/work/mementos-os?from=task");

    await expect(page.locator(".case-panel")).toContainText("Sample data only");
    await expect(
      page.getByRole("heading", { name: "What is deliberately not claimed" }),
    ).toBeVisible();
    await expect(page.getByText(/No live database/)).toBeVisible();
  });
});
