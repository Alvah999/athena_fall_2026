import { expect, test } from "@playwright/test";

const LIVE_URLS = [
  "https://alvah999.github.io/Unana/",
  "https://alvah999.github.io/BeautyShopWeb/",
  "https://alvah999.github.io/TravelAgencyWeb/",
  "https://alvah999.github.io/HorseRacingGame/",
  "https://alvah999.github.io/Solaris-/",
  "https://alvah999.github.io/vibecode-cofee-shop/",
];

test.describe("project index", () => {
  test("lists every project with evidence", async ({ page }) => {
    await page.goto("/work");

    await expect(page.locator(".project-card")).toHaveCount(9);
    await expect(
      page.getByRole("heading", { level: 1, name: /Work, with the evidence/i }),
    ).toBeVisible();
    await expect(page.locator(".index-note")).toContainText(
      "8 December 2026",
    );
  });

  test("publishes only the verified destinations", async ({ page }) => {
    await page.goto("/work");

    for (const url of LIVE_URLS) {
      const link = page.locator(`.project-card a[href="${url}"]`);
      await expect(link).toHaveCount(1);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noreferrer/);
    }

    const aka = page.locator(".project-card", { hasText: "AKA OS" });
    await expect(
      aka.getByRole("link", { name: /View source/i }),
    ).toHaveAttribute("href", "https://github.com/Alvah999/Aka");
    await expect(aka).toContainText(/do not expose publicly/i);

    const gallery = page.locator(".project-card", {
      hasText: "VIRTUAL GALLERY",
    });
    await expect(gallery.locator(".project-link")).toHaveCount(0);
    await expect(gallery).toContainText("Not publicly released");

    const mementos = page.locator(".project-card", { hasText: "MEMENTOS OS" });
    await expect(
      mementos.getByRole("link", { name: /Read case study/i }),
    ).toHaveAttribute("href", "/work/mementos-os");
    await expect(mementos).toContainText("Sample data only");
  });

  test("labels each evidence type", async ({ page }) => {
    await page.goto("/work");

    await expect(page.locator(".evidence")).toHaveCount(9);
    for (const label of [
      "Live · verified",
      "Source only",
      "Case study",
      "Local build",
    ]) {
      await expect(
        page.locator(".evidence", { hasText: label }).first(),
      ).toBeVisible();
    }
  });
});
