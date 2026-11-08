import { test, expect } from "@playwright/test";

/**
 * Regression: first-visit (fresh browser / incognito) seeding.
 *
 * The app is localStorage-only with a client-side seeder (`initDb`). The
 * storefront must seed itself — a brand-new visitor with empty storage should
 * see the full menu without ever visiting /ordal, and the DB keys should be
 * populated. See lib/db/seed.ts and components/storefront-chrome.tsx.
 */
test("first visit seeds the menu without visiting the admin", async ({ page }) => {
  await page.goto("/");

  // Menu renders seeded products (12 static items from lib/products.ts).
  await expect(page.locator("article.card")).toHaveCount(12);
  await expect(page.getByText("12 minuman di menu")).toBeVisible();

  // Client DB was seeded into localStorage by the storefront.
  const state = await page.evaluate(() => {
    const raw = localStorage.getItem("kolshop.db.products") ?? "[]";
    try {
      return { count: JSON.parse(raw).length, keys: Object.keys(localStorage) };
    } catch {
      return { count: 0, keys: [] };
    }
  });
  expect(state.count).toBe(12);
  expect(state.keys).toEqual(
    expect.arrayContaining([
      "kolshop.db.users",
      "kolshop.db.categories",
      "kolshop.db.products",
      "kolshop.db.settings",
    ]),
  );
});
