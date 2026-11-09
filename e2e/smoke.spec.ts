import { test, expect } from "@playwright/test";

/**
 * Smoke coverage for the storefront: home render + the happy-path add-to-cart
 * flow (localStorage-backed, so it works fully client-side).
 *
 * Copy is asserted against the default Indonesian locale (no cookies set).
 */

test("home renders the menu", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("h1")).toContainText("Kopi enak,");
  await expect(page.getByRole("heading", { name: "Menu Kami" })).toBeVisible();
  await expect(page.locator("article.card").first()).toBeVisible();
  await expect(page.locator("article.card")).toHaveCount(12);

  const espressoCard = page.locator("article.card").filter({ hasText: "Espresso" });
  await expect(espressoCard.getByRole("img", { name: "Espresso" })).toHaveAttribute("src", /espresso\.png/i);
});

test("add to cart and view the cart", async ({ page }) => {
  await page.goto("/");

  const productName = "Espresso";
  const card = page.locator("article.card").filter({ hasText: productName });

  await card.getByRole("button", { name: "Tambah ke Keranjang" }).click();
  await expect(card.getByRole("button", { name: "Ditambahkan" })).toBeVisible();

  const cartFab = page.getByLabel("Buka keranjang");
  await expect(cartFab.locator(".badge")).toHaveText("1");

  await cartFab.click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByRole("heading", { name: "Keranjang" })).toBeVisible();

  const line = page.locator("ul li").filter({ hasText: productName });
  await expect(line).toBeVisible();
  await expect(line.getByRole("img", { name: productName })).toHaveAttribute("src", /espresso\.png/i);
  await expect(page.getByText("Ringkasan")).toBeVisible();
  await expect(line).toContainText("Rp");
  await expect(line).toContainText("22.000");
});
