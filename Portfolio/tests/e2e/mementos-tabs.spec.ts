import { expect, test } from "@playwright/test";

test.describe("MEMENTOS walkthrough", () => {
  test("reads the tab from the URL and switches views", async ({ page }) => {
    await page.goto("/sketchbook?tab=task#mementos");

    const taskTab = page.getByRole("tab", { name: "Task" });
    const personTab = page.getByRole("tab", { name: "Person" });

    await expect(taskTab).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#panel-task")).toBeVisible();
    await expect(page.locator("#panel-project")).toBeHidden();
    await expect(
      page.getByRole("heading", { name: "The work becomes steps" }),
    ).toBeVisible();

    await personTab.click();

    await expect(page).toHaveURL(/tab=person/);
    await expect(personTab).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#panel-person")).toBeVisible();
    await expect(page.locator("#panel-task")).toBeHidden();
    await expect(
      page.getByRole("heading", { name: "One owner, three angles" }),
    ).toBeVisible();
  });

  test("supports roving arrow-key focus", async ({ page }) => {
    await page.goto("/sketchbook?tab=project#mementos");

    const projectTab = page.getByRole("tab", { name: "Project" });
    const taskTab = page.getByRole("tab", { name: "Task" });

    await projectTab.focus();
    await page.keyboard.press("ArrowRight");

    await expect(taskTab).toHaveAttribute("aria-selected", "true");
    await expect(taskTab).toBeFocused();
    await expect(page).toHaveURL(/tab=task/);
  });

  test("keeps the credits honest", async ({ page }) => {
    await page.goto("/sketchbook?tab=project#mementos");

    const credits = page.locator(".credits");
    await expect(credits).toContainText(
      "concept, interface and build by KHUSLEN, sole developer",
    );
    await expect(credits).toContainText(
      "UI/UX contribution: name to be confirmed (placeholder)",
    );
    await expect(credits).toContainText("Sample workspace data only");
  });

  test("preview is labelled as a coded mock", async ({ page }) => {
    await page.goto("/sketchbook?tab=project#mementos");

    const panel = page.locator("#panel-project");
    await expect(panel.locator('[role="img"]')).toHaveAttribute(
      "aria-label",
      /coded MEMENTOS mock-up/i,
    );
    await expect(
      panel.getByRole("link", { name: /Read case study/i }),
    ).toHaveAttribute("href", "/work/mementos-os?from=project");
  });
});
