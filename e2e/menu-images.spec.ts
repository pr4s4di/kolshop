import { test, expect } from "@playwright/test";
import { PRODUCTS } from "../lib/products";

test.describe("Menu images end-to-end verification", () => {
  test("storefront renders all 12 menu items with real loaded images", async ({ page }) => {
    await page.goto("/");

    // 12 cards rendered
    const cards = page.locator('[data-slot="card"][role="article"]');
    await expect(cards).toHaveCount(12);

    // Verify each product's card, image src, and ensure image loads properly
    for (const product of PRODUCTS) {
      const card = cards.filter({ has: page.getByRole("heading", { name: product.name, exact: true }) });
      await card.scrollIntoViewIfNeeded();
      await expect(card).toBeVisible();

      const img = card.locator("img");
      await expect(img).toBeVisible();

      // Check src includes the image filename
      const filename = product.image!.split("/").pop()!;
      await expect(img).toHaveAttribute("src", new RegExp(filename));

      // Wait for image decode/load
      await img.evaluate(async (image: HTMLImageElement) => {
        if (!image.complete) {
          await new Promise((resolve) => {
            image.onload = resolve;
            image.onerror = resolve;
          });
        }
      });
      const naturalWidth = await img.evaluate((image: HTMLImageElement) => image.naturalWidth);
      expect(naturalWidth).toBeGreaterThan(0);
    }
  });

  test("cart displays product image when items are added", async ({ page }) => {
    await page.goto("/");

    const card = page.locator('[data-slot="card"][role="article"]').filter({ hasText: "Matcha Latte" });
    await card.getByRole("button", { name: "Tambah ke Keranjang" }).click();

    const cartFab = page.getByLabel("Buka keranjang");
    await cartFab.click();
    await expect(page).toHaveURL(/\/cart$/);

    const line = page.locator("ul li").filter({ hasText: "Matcha Latte" });
    await expect(line).toBeVisible();

    const img = line.locator("img");
    await expect(img).toBeVisible();
    await expect(img).toHaveAttribute("src", /matcha_latte\.png/i);

    // Wait for image decode/load
    await img.evaluate(async (image: HTMLImageElement) => {
      if (!image.complete) {
        await new Promise((resolve) => {
          image.onload = resolve;
          image.onerror = resolve;
        });
      }
    });
    const naturalWidth = await img.evaluate((el: HTMLImageElement) => el.naturalWidth);
    expect(naturalWidth).toBeGreaterThan(0);
  });

  test("ordal products table & POS show product images", async ({ page }) => {
    // 1. Log in to ordal
    await page.goto("/ordal/login");
    await page.fill("#ordal-login-email", "owner@kolshop.local");
    await page.fill("#ordal-login-password", "kolshop123");
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/ordal$/);

    // 2. Visit Products page
    await page.goto("/ordal/products");
    await expect(page.getByRole("heading", { name: "Products" })).toBeVisible();

    const productRows = page.locator("table tbody tr");
    await expect(productRows).toHaveCount(12);

    // Verify each row has an image thumbnail loaded
    const rowImages = productRows.locator("img");
    await expect(rowImages).toHaveCount(12);

    // Check modal image preview
    const espressoRow = productRows.filter({ hasText: "Espresso" });
    await espressoRow.getByRole("button", { name: "Edit" }).click();

    await expect(page.getByRole("heading", { name: "Edit Espresso" })).toBeVisible();
    const modalImg = page.locator('[role="dialog"] img[alt="Preview"]');
    await expect(modalImg).toBeVisible();
    await expect(modalImg).toHaveAttribute("src", /espresso\.png/i);

    // Close modal
    await page.click('button:has-text("Cancel")');

    // 3. Visit POS page
    await page.goto("/ordal/pos");
    await expect(page.getByRole("heading", { name: "Point of Sale" })).toBeVisible();

    // Verify product buttons have images
    const posButtons = page.locator('[data-slot="pos-product"]');
    await expect(posButtons).toHaveCount(12);
    const posImages = posButtons.locator("img");
    await expect(posImages).toHaveCount(12);

    // Add Americano to POS order
    const americanoBtn = posButtons.filter({ hasText: "Americano" });
    await americanoBtn.click();

    // Verify order item in right panel shows image
    const orderLineImg = page.locator('[data-slot="pos-order-lines"] img');
    await expect(orderLineImg).toBeVisible();
    await expect(orderLineImg).toHaveAttribute("src", /americano\.png/i);
  });
});
