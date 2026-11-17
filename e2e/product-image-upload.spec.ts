import { test, expect } from "@playwright/test";

// 1x1 red PNG buffer
const TEST_PNG_BUFFER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("Product Image Upload in Admin Panel", () => {
  test("creates a product with uploaded image, verifies on storefront, and removes image", async ({ page }) => {
    // 1. Admin login to /ordal
    await page.goto("/ordal/login");
    await page.fill("#ordal-login-email", "owner@kolshop.local");
    await page.fill("#ordal-login-password", "kolshop123");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/ordal$/);

    // 2. Navigate to Products page
    await page.goto("/ordal/products");
    await expect(page.getByRole("heading", { name: "Products" })).toBeVisible();

    // 3. Open New Product modal
    await page.getByRole("button", { name: "New product" }).click();
    await expect(page.getByRole("heading", { name: "New product" })).toBeVisible();

    // 4. Fill in product details
    const uniqueProductName = `Artisan Brew ${Date.now()}`;
    await page.fill("#product-name", uniqueProductName);
    await page.selectOption("#product-category", { index: 1 });
    await page.fill("#product-price", "35000");

    // 5. Upload image using setInputFiles
    const fileInput = page.locator('input[data-testid="product-image-file"]');
    await fileInput.setInputFiles({
      name: "artisan-brew.png",
      mimeType: "image/png",
      buffer: TEST_PNG_BUFFER,
    });

    // Verify compression badge appears and "Remove photo" button is visible
    await expect(page.getByRole("button", { name: "Remove photo" })).toBeVisible();
    await expect(page.locator('[role="dialog"] img[alt="Preview"]')).toBeVisible();

    // 6. Save product
    await page.getByRole("button", { name: "Create product" }).click();

    // 7. Verify product appears in the table with uploaded image
    const newRow = page.locator("table tbody tr").filter({ hasText: uniqueProductName });
    await expect(newRow).toBeVisible();
    const rowImg = newRow.locator("img");
    await expect(rowImg).toBeVisible();
    await expect(rowImg).toHaveAttribute("src", /^data:image\//);

    // 8. Verify product card on home page / renders with naturalWidth > 0
    await page.goto("/");
    const card = page.locator('[data-slot="card"][role="article"]').filter({ hasText: uniqueProductName });
    await expect(card).toBeVisible();

    const cardImg = card.locator("img");
    await expect(cardImg).toBeVisible();
    await expect(cardImg).toHaveAttribute("src", /^data:image\//);

    // Wait for image decode/load
    await cardImg.evaluate(async (image: HTMLImageElement) => {
      if (!image.complete) {
        await new Promise((resolve) => {
          image.onload = resolve;
          image.onerror = resolve;
        });
      }
    });
    const naturalWidth = await cardImg.evaluate((img: HTMLImageElement) => img.naturalWidth);
    expect(naturalWidth).toBeGreaterThan(0);

    // Verify product shows up in POS with uploaded image
    await page.goto("/ordal/pos");
    await expect(page.getByRole("heading", { name: "Point of Sale" })).toBeVisible();
    const posBtn = page.locator('[data-slot="pos-product"]').filter({ hasText: uniqueProductName });
    await expect(posBtn).toBeVisible();
    const posImg = posBtn.locator("img");
    await expect(posImg).toBeVisible();
    await expect(posImg).toHaveAttribute("src", /^data:image\//);

    // 9. Go back to /ordal/products, edit the product, click "Remove photo", and save
    await page.goto("/ordal/products");
    const editRow = page.locator("table tbody tr").filter({ hasText: uniqueProductName });
    await editRow.getByRole("button", { name: "Edit" }).click();

    await expect(page.getByRole("heading", { name: `Edit ${uniqueProductName}` })).toBeVisible();
    await expect(page.getByRole("button", { name: "Remove photo" })).toBeVisible();

    // Click "Remove photo"
    await page.getByRole("button", { name: "Remove photo" }).click();
    await expect(page.getByRole("button", { name: "Remove photo" })).not.toBeVisible();

    // Save changes
    await page.getByRole("button", { name: "Save changes" }).click();

    // Verify row image is reverted to fallback cup icon (no <img> in row thumbnail)
    const updatedRow = page.locator("table tbody tr").filter({ hasText: uniqueProductName });
    await expect(updatedRow).toBeVisible();
    await expect(updatedRow.locator("img")).toHaveCount(0);

    // Verify on home page / that fallback cup icon is rendered
    await page.goto("/");
    const updatedCard = page.locator('[data-slot="card"][role="article"]').filter({ hasText: uniqueProductName });
    await expect(updatedCard).toBeVisible();
    await expect(updatedCard.locator("img")).toHaveCount(0);
    // Should display photoSoon indicator
    await expect(updatedCard.locator("svg")).toBeVisible();
  });

  test("rejects non-image files with clear error message", async ({ page }) => {
    // 1. Admin login
    await page.goto("/ordal/login");
    await page.fill("#ordal-login-email", "owner@kolshop.local");
    await page.fill("#ordal-login-password", "kolshop123");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/ordal$/);

    // 2. Open New Product modal
    await page.goto("/ordal/products");
    await page.getByRole("button", { name: "New product" }).click();
    await expect(page.getByRole("heading", { name: "New product" })).toBeVisible();

    // 3. Upload text file
    const fileInput = page.locator('input[data-testid="product-image-file"]');
    await fileInput.setInputFiles({
      name: "sample.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("not an image content"),
    });

    // 4. Verify validation error is displayed
    await expect(page.locator('[data-slot="field-error"]')).toContainText("Please select a valid image file.");
    // Verify preview remains empty / fallback cup
    await expect(page.locator('[role="dialog"] img[alt="Preview"]')).toHaveCount(0);
  });

  test("downsamples large images to max 600x600 with compression badge", async ({ page }) => {
    // 1. Admin login
    await page.goto("/ordal/login");
    await page.fill("#ordal-login-email", "owner@kolshop.local");
    await page.fill("#ordal-login-password", "kolshop123");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/ordal$/);

    // 2. Open New Product modal
    await page.goto("/ordal/products");
    await page.getByRole("button", { name: "New product" }).click();

    // Generate a 1200x800 image via canvas in page context
    const largePngBase64 = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 800;
      const ctx = canvas.getContext("2d");
      if (!ctx) return "";
      ctx.fillStyle = "#4a2c11";
      ctx.fillRect(0, 0, 1200, 800);
      ctx.fillStyle = "#ffffff";
      ctx.font = "48px sans-serif";
      ctx.fillText("Large Roast Coffee", 200, 400);
      return canvas.toDataURL("image/png").split(",")[1];
    });

    const fileInput = page.locator('input[data-testid="product-image-file"]');
    await fileInput.setInputFiles({
      name: "large-coffee.png",
      mimeType: "image/png",
      buffer: Buffer.from(largePngBase64, "base64"),
    });

    // Verify compression badge appears with format and size
    const badge = page.locator('[role="dialog"] [data-slot="badge"]').filter({ hasText: /(WebP|JPEG)/ });
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText(/(WebP|JPEG) · \d+ (B|KB|MB)/);

    // Verify preview image dimensions are scaled down to <= 600
    const previewImg = page.locator('[role="dialog"] img[alt="Preview"]');
    await expect(previewImg).toBeVisible();

    await previewImg.evaluate(async (image: HTMLImageElement) => {
      if (!image.complete) {
        await new Promise((resolve) => {
          image.onload = resolve;
          image.onerror = resolve;
        });
      }
    });

    const dims = await previewImg.evaluate((img: HTMLImageElement) => ({
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
    }));

    expect(dims.naturalWidth).toBeLessThanOrEqual(600);
    expect(dims.naturalHeight).toBeLessThanOrEqual(600);
    // Aspect ratio 1200x800 should be preserved (600x400)
    expect(dims.naturalWidth).toBe(600);
    expect(dims.naturalHeight).toBe(400);
  });

  test("manual image URL fallback updates preview and clears compression badge", async ({ page }) => {
    // 1. Admin login
    await page.goto("/ordal/login");
    await page.fill("#ordal-login-email", "owner@kolshop.local");
    await page.fill("#ordal-login-password", "kolshop123");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/ordal$/);

    // 2. Open New Product modal
    await page.goto("/ordal/products");
    await page.getByRole("button", { name: "New product" }).click();

    // 3. First upload an image to see badge
    const fileInput = page.locator('input[data-testid="product-image-file"]');
    await fileInput.setInputFiles({
      name: "artisan-brew.png",
      mimeType: "image/png",
      buffer: TEST_PNG_BUFFER,
    });
    const badge = page.locator('[role="dialog"] [data-slot="badge"]').filter({ hasText: /(WebP|JPEG)/ });
    await expect(badge).toBeVisible();

    // 4. Manually type an image URL in the fallback text field
    const urlInput = page.locator("#product-image");
    await urlInput.fill("/images/menu/espresso.png");

    // Compression badge should be cleared
    await expect(badge).not.toBeVisible();

    // Preview should now reflect the manually typed URL
    const previewImg = page.locator('[role="dialog"] img[alt="Preview"]');
    await expect(previewImg).toBeVisible();
    await expect(previewImg).toHaveAttribute("src", /espresso\.png/i);
  });
});
