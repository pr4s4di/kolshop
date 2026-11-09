import { createLocalStore } from "../local-store";
import { logAction } from "./logs";
import { getCurrentActor } from "./users";
import { listCategories } from "./categories";
import type { AddOn, Product, ProductVariant, Result } from "./types";

const PRODUCTS_KEY = "kolshop.db.products";

const FALLBACK_DATE = new Date(0).toISOString();

function isValidAddOn(v: unknown): v is AddOn {
  if (typeof v !== "object" || v === null) return false;
  const a = v as Record<string, unknown>;
  return typeof a.id === "string" && typeof a.label === "string" && typeof a.price === "number";
}

function normalizeVariant(v: unknown): ProductVariant | null {
  if (typeof v !== "object" || v === null) return null;
  const x = v as Record<string, unknown>;
  if (typeof x.id !== "string" || typeof x.label !== "string") return null;
  const price = typeof x.price === "number" && Number.isFinite(x.price) ? x.price : 0;
  return { id: x.id, label: x.label, price };
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "misc";
}

/** Accepts both legacy (`category`) and new (`categoryId`) shapes, normalizing where possible. */
function normalizeProduct(v: unknown): Product | null {
  if (typeof v !== "object" || v === null) return null;
  const p = v as Record<string, unknown>;
  if (typeof p.id !== "string" || typeof p.name !== "string") return null;

  let categoryId: string;
  if (typeof p.categoryId === "string" && p.categoryId) {
    categoryId = p.categoryId;
  } else if (p.category === "Coffee") {
    categoryId = "coffee";
  } else if (p.category === "Non-Coffee") {
    categoryId = "non-coffee";
  } else if (typeof p.category === "string" && p.category) {
    categoryId = slugify(p.category);
  } else {
    return null;
  }

  const variants = Array.isArray(p.variants)
    ? p.variants.map(normalizeVariant).filter((x): x is ProductVariant => x !== null)
    : [];
  const addOns = Array.isArray(p.addOns)
    ? p.addOns.filter(isValidAddOn)
    : [];

  return {
    id: p.id,
    name: p.name,
    categoryId,
    price: typeof p.price === "number" && Number.isFinite(p.price) ? p.price : 0,
    variants,
    addOns,
    image: typeof p.image === "string" && p.image ? p.image : undefined,
    active: typeof p.active === "boolean" ? p.active : true,
    createdAt: typeof p.createdAt === "string" ? p.createdAt : FALLBACK_DATE,
    updatedAt: typeof p.updatedAt === "string" ? p.updatedAt : FALLBACK_DATE,
  };
}

function parseProducts(raw: string | null): Product[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeProduct)
      .filter((p): p is Product => p !== null);
  } catch {
    return [];
  }
}

export const productsStore = createLocalStore<Product[]>(PRODUCTS_KEY, parseProducts, []);

export function listProducts(): Product[] {
  return [...productsStore.getSnapshot()];
}

function validateVariants(variants: ProductVariant[]): string | null {
  for (const v of variants) {
    if (!v.label.trim()) return "every variant needs a label";
    if (!Number.isFinite(v.price) || v.price < 0) return "variant price must be a number greater than or equal to 0";
  }
  return null;
}

export function createProduct(input: {
  name: string;
  categoryId: string;
  price: number;
  variants: ProductVariant[];
  addOns: AddOn[];
  image?: string;
}): Result<Product> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "product name is required" };
  if (!listCategories().some((c) => c.id === input.categoryId)) {
    return { ok: false, error: "category not found" };
  }
  const variantError = validateVariants(input.variants);
  if (variantError) return { ok: false, error: variantError };
  const now = new Date().toISOString();
  const product: Product = {
    id: crypto.randomUUID(),
    name,
    categoryId: input.categoryId,
    price: input.price,
    variants: input.variants.map((v) => ({ ...v, label: v.label.trim() })),
    addOns: [...input.addOns],
    image: input.image,
    active: true,
    createdAt: now,
    updatedAt: now,
  };
  productsStore.write([...productsStore.getSnapshot(), product]);
  const a = getCurrentActor();
  logAction({
    actorId: a?.id ?? null,
    actorName: a?.name ?? null,
    action: "product.create",
    targetType: "product",
    targetId: product.id,
    detail: `Created product "${name}"`,
  });
  return { ok: true, value: product };
}

export function updateProduct(
  id: string,
  patch: {
    name?: string;
    categoryId?: string;
    price?: number;
    variants?: ProductVariant[];
    addOns?: AddOn[];
    image?: string | null;
    active?: boolean;
  },
): Result<Product> {
  const products = productsStore.getSnapshot();
  const index = products.findIndex((p) => p.id === id);
  if (index === -1) return { ok: false, error: "product not found" };
  const current = products[index];
  if (patch.name !== undefined && !patch.name.trim()) {
    return { ok: false, error: "product name is required" };
  }
  if (patch.categoryId !== undefined && !listCategories().some((c) => c.id === patch.categoryId)) {
    return { ok: false, error: "category not found" };
  }
  if (patch.variants !== undefined) {
    const variantError = validateVariants(patch.variants);
    if (variantError) return { ok: false, error: variantError };
  }
  const updated: Product = {
    ...current,
    name: patch.name !== undefined ? patch.name.trim() : current.name,
    categoryId: patch.categoryId ?? current.categoryId,
    price: patch.price ?? current.price,
    variants: patch.variants !== undefined
      ? patch.variants.map((v) => ({ ...v, label: v.label.trim() }))
      : current.variants,
    addOns: patch.addOns ?? current.addOns,
    image: patch.image !== undefined ? (patch.image || undefined) : current.image,
    active: patch.active ?? current.active,
    updatedAt: new Date().toISOString(),
  };
  const copy = [...products];
  copy[index] = updated;
  productsStore.write(copy);
  const a = getCurrentActor();
  logAction({
    actorId: a?.id ?? null,
    actorName: a?.name ?? null,
    action: "product.update",
    targetType: "product",
    targetId: id,
    detail: `Updated product "${updated.name}"`,
  });
  return { ok: true, value: updated };
}

export function deleteProduct(id: string): Result<Product> {
  const products = productsStore.getSnapshot();
  const index = products.findIndex((p) => p.id === id);
  if (index === -1) return { ok: false, error: "product not found" };
  const current = products[index];
  productsStore.write(products.filter((p) => p.id !== id));
  const a = getCurrentActor();
  logAction({
    actorId: a?.id ?? null,
    actorName: a?.name ?? null,
    action: "product.delete",
    targetType: "product",
    targetId: id,
    detail: `Deleted product "${current.name}"`,
  });
  return { ok: true, value: current };
}
