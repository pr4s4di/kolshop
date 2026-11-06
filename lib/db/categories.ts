import { createLocalStore } from "../local-store";
import { logAction } from "./logs";
import { productsStore } from "./products";
import { getCurrentActor } from "./users";
import type { Category, Result } from "./types";

const CATEGORIES_KEY = "kolshop.db.categories";

const FALLBACK_DATE = new Date(0).toISOString();

function normalizeCategory(v: unknown): Category | null {
  if (typeof v !== "object" || v === null) return null;
  const c = v as Record<string, unknown>;
  if (typeof c.id !== "string" || typeof c.name !== "string") return null;
  return {
    id: c.id,
    name: c.name,
    sortOrder: typeof c.sortOrder === "number" ? c.sortOrder : 0,
    active: typeof c.active === "boolean" ? c.active : true,
    createdAt: typeof c.createdAt === "string" ? c.createdAt : FALLBACK_DATE,
    updatedAt: typeof c.updatedAt === "string" ? c.updatedAt : FALLBACK_DATE,
  };
}

function parseCategories(raw: string | null): Category[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeCategory)
      .filter((c): c is Category => c !== null);
  } catch {
    return [];
  }
}

export const categoriesStore = createLocalStore<Category[]>(CATEGORIES_KEY, parseCategories, []);

/** Categories ordered by sortOrder ascending (ties broken by name). */
export function listCategories(): Category[] {
  return [...categoriesStore.getSnapshot()].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
}

export function createCategory(input: { name: string; sortOrder?: number }): Result<Category> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "category name is required" };
  const categories = categoriesStore.getSnapshot();
  if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
    return { ok: false, error: "category already exists" };
  }
  const now = new Date().toISOString();
  const maxOrder = categories.reduce((max, c) => Math.max(max, c.sortOrder), 0);
  const category: Category = {
    id: crypto.randomUUID(),
    name,
    sortOrder: input.sortOrder ?? maxOrder + 1,
    active: true,
    createdAt: now,
    updatedAt: now,
  };
  categoriesStore.write([...categories, category]);
  const a = getCurrentActor();
  logAction({
    actorId: a?.id ?? null,
    actorName: a?.name ?? null,
    action: "category.create",
    targetType: "category",
    targetId: category.id,
    detail: `Created category "${name}"`,
  });
  return { ok: true, value: category };
}

export function updateCategory(
  id: string,
  patch: { name?: string; active?: boolean; sortOrder?: number },
): Result<Category> {
  const categories = categoriesStore.getSnapshot();
  const index = categories.findIndex((c) => c.id === id);
  if (index === -1) return { ok: false, error: "category not found" };
  const current = categories[index];
  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (!name) return { ok: false, error: "category name is required" };
    if (categories.some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) {
      return { ok: false, error: "category already exists" };
    }
  }
  const updated: Category = {
    ...current,
    name: patch.name !== undefined ? patch.name.trim() : current.name,
    active: patch.active ?? current.active,
    sortOrder: patch.sortOrder ?? current.sortOrder,
    updatedAt: new Date().toISOString(),
  };
  const copy = [...categories];
  copy[index] = updated;
  categoriesStore.write(copy);
  const a = getCurrentActor();
  logAction({
    actorId: a?.id ?? null,
    actorName: a?.name ?? null,
    action: "category.update",
    targetType: "category",
    targetId: id,
    detail: `Updated category "${updated.name}"`,
  });
  return { ok: true, value: updated };
}

export function deleteCategory(id: string): Result<Category> {
  const categories = categoriesStore.getSnapshot();
  const current = categories.find((c) => c.id === id);
  if (!current) return { ok: false, error: "category not found" };
  const inUse = productsStore.getSnapshot().some((p) => p.categoryId === id);
  if (inUse) return { ok: false, error: "category is in use by products" };
  categoriesStore.write(categories.filter((c) => c.id !== id));
  const a = getCurrentActor();
  logAction({
    actorId: a?.id ?? null,
    actorName: a?.name ?? null,
    action: "category.delete",
    targetType: "category",
    targetId: id,
    detail: `Deleted category "${current.name}"`,
  });
  return { ok: true, value: current };
}
