import { PRODUCTS } from "../products";
import { productsStore } from "./products";
import { categoriesStore } from "./categories";
import { DEFAULT_SETTINGS, hasPersistedSettings, settingsStore } from "./settings";
import { hashPassword, usersStore } from "./users";
import type { AddOn, Category, Product, User } from "./types";

const DEFAULT_ADDONS: AddOn[] = [
  { id: "extra-syrup", label: "Extra Syrup", price: 5000 },
  { id: "extra-sugar", label: "Extra Sugar", price: 2000 },
];

const CATEGORY_ID_BY_NAME: Record<string, string> = {
  Coffee: "coffee",
  "Non-Coffee": "non-coffee",
};

/**
 * Idempotent seed: populates categories, settings, users, and the product catalog
 * only when their stores are empty (settings via localStorage key presence).
 * - Seeds the two stock categories first (Coffee / Non-Coffee).
 * - Seeds a master user (owns the system; capabilities stored as [] — master is
 *   implicitly all-capable, see README).
 * - Seeds the static catalog from lib/products.ts, mapping its legacy `category`
 *   to a `categoryId`, adding default add-ons to every product except Mineral
 *   Water (id "mineral-water"), and defaulting each variant's price to 0.
 * - Seeds DEFAULT_SETTINGS so POS tax/fulfillment behavior is well-defined.
 */
export async function initDb(): Promise<void> {
  if (categoriesStore.getSnapshot().length === 0) {
    const now = new Date().toISOString();
    const seeded: Category[] = [
      { id: "coffee", name: "Coffee", sortOrder: 1, active: true, createdAt: now, updatedAt: now },
      { id: "non-coffee", name: "Non-Coffee", sortOrder: 2, active: true, createdAt: now, updatedAt: now },
    ];
    categoriesStore.write(seeded);
  }

  if (usersStore.getSnapshot().length === 0) {
    const now = new Date().toISOString();
    const master: User = {
      id: crypto.randomUUID(),
      name: "Owner",
      email: "owner@kolshop.local",
      passwordHash: await hashPassword("kolshop123"),
      role: "master",
      capabilities: [],
      active: true,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    };
    usersStore.write([master]);
  }

  if (productsStore.getSnapshot().length === 0) {
    const now = new Date().toISOString();
    const seeded: Product[] = PRODUCTS.map((p) => ({
      id: p.id,
      name: p.name,
      categoryId: CATEGORY_ID_BY_NAME[p.category] ?? "non-coffee",
      price: p.price,
      variants: p.variants.map((v) => ({ ...v, price: 0 })),
      addOns: p.id === "mineral-water" ? [] : DEFAULT_ADDONS.map((a) => ({ ...a })),
      image: p.image,
      active: true,
      createdAt: now,
      updatedAt: now,
    }));
    productsStore.write(seeded);
  } else {
    // Backfill images for existing default products if missing from earlier storage
    const currentProducts = productsStore.getSnapshot();
    const defaultImageMap = new Map(PRODUCTS.map((p) => [p.id, p.image]));
    let modified = false;
    const updated = currentProducts.map((p) => {
      const defaultImage = defaultImageMap.get(p.id);
      if (!p.image && defaultImage) {
        modified = true;
        return { ...p, image: defaultImage };
      }
      return p;
    });
    if (modified) {
      productsStore.write(updated);
    }
  }

  if (!hasPersistedSettings()) {
    settingsStore.write({ ...DEFAULT_SETTINGS });
  }
}
