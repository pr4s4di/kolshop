"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Button, Card, EmptyState, Field, Input, SectionHeading, cn } from "@/components/ui";
import { BeanIcon, CupIcon, PlusIcon, TrashIcon, XIcon } from "@/components/icons";
import { EditIcon, Modal, NoAccess, useCurrentUser } from "../_shared";
import { compressImageFile, formatBytes, isUnoptimizedImage } from "@/lib/image";
import {
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  hasCapability,
  listCategories,
  listProducts,
  updateCategory,
  updateProduct,
  type AddOn,
  type Category,
  type Product,
  type ProductVariant,
} from "@/lib/db";
import { formatIDR } from "@/lib/format";

type AddOnDraft = { id?: string; label: string; price: string };
type VariantDraft = { id?: string; label: string; price: string };

type FormState = {
  name: string;
  categoryId: string;
  price: string;
  image: string;
  variants: VariantDraft[];
  addOns: AddOnDraft[];
  active: boolean;
};

const EMPTY_FORM: FormState = {
  name: "",
  categoryId: "",
  price: "",
  image: "",
  variants: [],
  addOns: [],
  active: true,
};

function formFromProduct(p: Product): FormState {
  return {
    name: p.name,
    categoryId: p.categoryId,
    price: String(p.price),
    image: p.image ?? "",
    variants: p.variants.map((v) => ({ id: v.id, label: v.label, price: String(v.price) })),
    addOns: p.addOns.map((a) => ({ id: a.id, label: a.label, price: String(a.price) })),
    active: p.active,
  };
}

export default function ProductsPage() {
  const user = useCurrentUser();
  const canManage = user !== null && hasCapability(user, "products.manage");

  const [modal, setModal] = useState<{ mode: "create" } | { mode: "edit"; product: Product } | null>(null);
  const [catModal, setCatModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [, bump] = useState(0);

  if (!canManage) return <NoAccess feature="products (products.manage)" />;

  const products = listProducts();
  const categories = listCategories();
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const refresh = () => bump((n) => n + 1);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          kicker="Ordal"
          title="Products"
          description="Manage the menu: drinks, prices, factors, and add-ons."
        />
        <div className="flex gap-2.5">
          <Button variant="secondary" onClick={() => setCatModal(true)}>
            Categories
          </Button>
          <Button onClick={() => setModal({ mode: "create" })}>
            <PlusIcon className="h-4 w-4" />
            New product
          </Button>
        </div>
      </div>

      {error && (
        <p className="rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      {products.length === 0 ? (
        <Card>
          <EmptyState
            icon={<BeanIcon className="h-9 w-9" />}
            title="No products yet"
            body="Add your first product to start building the menu."
            action={
              <Button variant="secondary" onClick={() => setModal({ mode: "create" })}>
                <PlusIcon className="h-4 w-4" />
                New product
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="responsive-table w-full text-sm md:min-w-[760px]">
            <thead>
              <tr className="border-b border-border text-left text-xs font-bold uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3.5">Product</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Variants</th>
                <th className="px-5 py-3.5">Add-ons</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {products.map((p) => (
                <tr key={p.id} className="transition-colors hover:bg-cream-50">
                  <td data-label="Name" className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-cream-100 to-espresso-200/50 text-espresso-500">
                        {p.image ? (
                          <Image src={p.image} alt={p.name} fill sizes="44px" className="object-cover" unoptimized={isUnoptimizedImage(p.image)} />
                        ) : (
                          <CupIcon className="h-5 w-5" />
                        )}
                      </div>
                      <span className="font-semibold text-espresso-900">{p.name}</span>
                    </div>
                  </td>
                  <td data-label="Category" className="px-5 py-4 text-muted-foreground">
                    {categoryById.get(p.categoryId)?.name ?? p.categoryId}
                  </td>
                  <td data-label="Price" className="px-5 py-4 font-medium">{formatIDR(p.price)}</td>
                  <td data-label="Variants" className="px-5 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {p.variants.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        p.variants.map((v) => (
                          <span
                            key={v.id}
                            className="rounded-full bg-cream-100 px-2.5 py-0.5 text-xs font-semibold text-espresso-700"
                          >
                            {v.label}
                            {v.price > 0 ? ` · ${formatIDR(v.price)}` : ""}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td data-label="Add-ons" className="px-5 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {p.addOns.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        p.addOns.map((a) => (
                          <span
                            key={a.id}
                            className="rounded-full border border-caramel-500/40 bg-caramel-500/10 px-2.5 py-0.5 text-xs font-semibold text-caramel-700"
                          >
                            {a.label} · {formatIDR(a.price)}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td data-label="Status" className="px-5 py-4">
                    <span
                      className={
                        p.active
                          ? "inline-flex rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success"
                          : "inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"
                      }
                    >
                      {p.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td data-label="Actions" className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" size="sm" onClick={() => setModal({ mode: "edit", product: p })}>
                        <EditIcon className="h-4 w-4" />
                        Edit
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="border-destructive/40 text-destructive hover:border-destructive hover:bg-destructive/10"
                        onClick={() => setConfirmDelete(p)}
                      >
                        <TrashIcon className="h-4 w-4" />
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {modal && (
        <ProductModal
          state={modal}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            refresh();
          }}
        />
      )}

      {catModal && <CategoriesModal onClose={() => setCatModal(false)} />}

      {confirmDelete && (
        <DeleteProductModal
          product={confirmDelete}
          onClose={() => setConfirmDelete(null)}
          onDeleted={() => {
            setConfirmDelete(null);
            refresh();
          }}
          onError={setError}
        />
      )}
    </div>
  );
}

function ProductModal({
  state,
  onClose,
  onSaved,
}: {
  state: { mode: "create" } | { mode: "edit"; product: Product };
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = state.mode === "edit" ? state.product : null;
  const [form, setForm] = useState<FormState>(() => (editing ? formFromProduct(editing) : EMPTY_FORM));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadInfo, setUploadInfo] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categoryOptions = [...listCategories()].sort(
    (a, b) => Number(b.active) - Number(a.active) || a.sortOrder - b.sortOrder,
  );

  const handleFile = async (file: File) => {
    setUploadError("");
    setUploading(true);
    try {
      const res = await compressImageFile(file);
      setForm((prev) => ({ ...prev, image: res.dataUrl }));
      setUploadInfo(`${res.format === "webp" ? "WebP" : "JPEG"} · ${formatBytes(res.sizeBytes)}`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to process image.");
    } finally {
      setUploading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const submit = async () => {
    const name = form.name.trim();
    const price = Number(form.price);
    if (!name) {
      setFormError("Product name is required.");
      return;
    }
    if (!form.categoryId) {
      setFormError("Please choose a category.");
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError("Price must be a number greater than or equal to 0.");
      return;
    }
    if (form.addOns.some((a) => !a.label.trim())) {
      setFormError("Every add-on row needs a label.");
      return;
    }
    const addOns: AddOn[] = form.addOns
      .filter((a) => a.label.trim())
      .map((a) => ({ id: a.id ?? crypto.randomUUID(), label: a.label.trim(), price: Math.max(0, Number(a.price) || 0) }));
    const variants: ProductVariant[] = form.variants
      .filter((v) => v.label.trim())
      .map((v) => ({
        id: v.id ?? crypto.randomUUID(),
        label: v.label.trim(),
        price: Math.max(0, Number(v.price) || 0),
      }));
    const image = form.image.trim();
    const payload = {
      name,
      categoryId: form.categoryId,
      price,
      variants,
      addOns,
    };

    setSaving(true);
    setFormError("");
    const res = editing
      ? await updateProduct(editing.id, {
          ...payload,
          image: image || null,
          active: form.active,
        })
      : createProduct({
          ...payload,
          image: image || undefined,
        });
    setSaving(false);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    onSaved();
  };

  return (
    <Modal title={editing ? `Edit ${editing.name}` : "New product"} onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Field label="Name" htmlFor="product-name">
          <Input
            id="product-name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Espresso"
          />
        </Field>

        <Field label="Product Photo" htmlFor="product-image" error={uploadError}>
          <div className="space-y-3">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                "relative flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed p-4 transition-colors sm:flex-row",
                isDragging
                  ? "border-caramel-500 bg-caramel-50/50"
                  : "border-border bg-cream-50/40 hover:bg-cream-50",
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                id="product-image-file"
                data-testid="product-image-file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                  e.target.value = "";
                }}
              />

              <div className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-gradient-to-br from-cream-100 to-espresso-200/50 text-espresso-500">
                {form.image.trim() ? (
                  <Image
                    src={form.image.trim()}
                    alt="Preview"
                    fill
                    sizes="64px"
                    className="object-cover"
                    unoptimized={isUnoptimizedImage(form.image.trim())}
                  />
                ) : (
                  <CupIcon className="h-6 w-6" />
                )}
              </div>

              <div className="flex-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploading ? "Compressing..." : "Upload photo"}
                  </Button>

                  {form.image.trim() && (
                    <Button
                      type="button"
                      variant="soft"
                      size="sm"
                      onClick={() => {
                        setForm({ ...form, image: "" });
                        setUploadInfo("");
                        setUploadError("");
                      }}
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                      Remove photo
                    </Button>
                  )}

                  {uploadInfo && (
                    <span className="rounded-full bg-caramel-100 px-2.5 py-0.5 text-xs font-semibold text-caramel-800">
                      {uploadInfo}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Drag & drop PNG, JPEG, or WebP, or click to upload
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="product-image" className="text-xs font-medium text-muted-foreground">
                Or enter image URL / static path
              </label>
              <Input
                id="product-image"
                value={form.image}
                onChange={(e) => {
                  setForm({ ...form, image: e.target.value });
                  setUploadInfo("");
                }}
                placeholder="/images/menu/espresso.png or https://..."
                className="mt-1"
              />
            </div>
          </div>
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category" htmlFor="product-category">
            <select
              id="product-category"
              className="select cursor-pointer"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              <option value="" disabled>
                Select category
              </option>
              {categoryOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Price (IDR)" htmlFor="product-price">
            <Input
              id="product-price"
              type="number"
              min={0}
              step={500}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="25000"
            />
          </Field>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="field-label mb-0">Variants</p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setForm({ ...form, variants: [...form.variants, { label: "", price: "" }] })}
            >
              <PlusIcon className="h-4 w-4" />
              Add variant
            </Button>
          </div>
          {form.variants.length === 0 && <p className="text-sm text-muted-foreground">No variants yet.</p>}
          <div className="space-y-2.5">
            {form.variants.map((row, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <Input
                  aria-label="Variant label"
                  value={row.label}
                  onChange={(e) => {
                    const next = [...form.variants];
                    next[i] = { ...row, label: e.target.value };
                    setForm({ ...form, variants: next });
                  }}
                  placeholder="Ice"
                />
                <Input
                  aria-label="Variant price"
                  type="number"
                  min={0}
                  step={500}
                  value={row.price}
                  onChange={(e) => {
                    const next = [...form.variants];
                    next[i] = { ...row, price: e.target.value };
                    setForm({ ...form, variants: next });
                  }}
                  placeholder="0 = free"
                  className="w-28"
                />
                <button
                  type="button"
                  aria-label="Remove variant row"
                  onClick={() => setForm({ ...form, variants: form.variants.filter((_, j) => j !== i) })}
                  className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full border border-espresso-200 text-espresso-700 transition-colors hover:border-destructive/50 hover:text-destructive"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="field-label mb-0">Add-ons</p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setForm({ ...form, addOns: [...form.addOns, { label: "", price: "" }] })}
            >
              <PlusIcon className="h-4 w-4" />
              Add row
            </Button>
          </div>
          {form.addOns.length === 0 && <p className="text-sm text-muted-foreground">No add-ons yet.</p>}
          <div className="space-y-2.5">
            {form.addOns.map((row, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <Input
                  aria-label="Add-on name"
                  value={row.label}
                  onChange={(e) => {
                    const next = [...form.addOns];
                    next[i] = { ...row, label: e.target.value };
                    setForm({ ...form, addOns: next });
                  }}
                  placeholder="Extra shot"
                />
                <Input
                  aria-label="Add-on price"
                  type="number"
                  min={0}
                  step={500}
                  value={row.price}
                  onChange={(e) => {
                    const next = [...form.addOns];
                    next[i] = { ...row, price: e.target.value };
                    setForm({ ...form, addOns: next });
                  }}
                  placeholder="5000"
                  className="w-28"
                />
                <button
                  type="button"
                  aria-label="Remove add-on row"
                  onClick={() => setForm({ ...form, addOns: form.addOns.filter((_, j) => j !== i) })}
                  className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full border border-espresso-200 text-espresso-700 transition-colors hover:border-destructive/50 hover:text-destructive"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {editing && (
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-espresso-800">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="h-4 w-4 accent-espresso-500"
            />
            Product is active
          </label>
        )}

        {formError && <p className="field-error">{formError}</p>}

        <div className="flex justify-end gap-3 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Create product"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function CategoriesModal({ onClose }: { onClose: () => void }) {
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const [editName, setEditName] = useState<Record<string, string>>({});
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [, bump] = useState(0);
  const refresh = () => bump((n) => n + 1);

  const categories = listCategories();

  const clearDraft = (id: string) => {
    setEditName((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const add = () => {
    if (!newName.trim()) {
      setError("Category name is required.");
      return;
    }
    const res = createCategory({ name: newName });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNewName("");
    setError("");
    refresh();
  };

  const saveName = (c: Category) => {
    const next = (editName[c.id] ?? c.name).trim();
    if (next === c.name) {
      clearDraft(c.id);
      return;
    }
    const res = updateCategory(c.id, { name: next });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError("");
    clearDraft(c.id);
    refresh();
  };

  const toggleActive = (c: Category) => {
    const res = updateCategory(c.id, { active: !c.active });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError("");
    refresh();
  };

  const confirmDelete = (c: Category) => {
    const res = deleteCategory(c.id);
    if (!res.ok) {
      setError(res.error);
      setPendingDelete(null);
      return;
    }
    setError("");
    setPendingDelete(null);
    refresh();
  };

  return (
    <Modal title="Categories" onClose={onClose}>
      <div className="flex items-center gap-2.5">
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            // Enter also confirms an IME composition (CJK input); submitting then
            // would commit half-composed text. Same for the 229 keyCode some IMEs send.
            if (e.key !== "Enter" || e.nativeEvent.isComposing || e.keyCode === 229) return;
            e.preventDefault();
            add();
          }}
          placeholder="New category name"
        />
        <Button type="button" onClick={add}>
          Add
        </Button>
      </div>

      {error && <p className="field-error mt-3">{error}</p>}

      <ul className="mt-5 space-y-2.5">
        {categories.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-background p-3">
            <Input
              value={editName[c.id] ?? c.name}
              onChange={(e) => setEditName((prev) => ({ ...prev, [c.id]: e.target.value }))}
              onBlur={() => saveName(c)}
              aria-label={`Category name for ${c.name}`}
              className="min-w-40 flex-1"
            />
            <span className="text-xs font-semibold text-muted-foreground">#{c.sortOrder}</span>
            <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-espresso-800">
              <input
                type="checkbox"
                checked={c.active}
                onChange={() => toggleActive(c)}
                className="h-4 w-4 accent-espresso-500"
              />
              Active
            </label>
            {pendingDelete === c.id ? (
              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  className="border-destructive/40 text-destructive hover:bg-destructive/10"
                  onClick={() => confirmDelete(c)}
                >
                  Confirm
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setPendingDelete(null)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                className="border-destructive/40 text-destructive hover:bg-destructive/10"
                onClick={() => setPendingDelete(c.id)}
              >
                <TrashIcon className="h-4 w-4" />
                Delete
              </Button>
            )}
          </li>
        ))}
        {categories.length === 0 && <p className="text-sm text-muted-foreground">No categories yet.</p>}
      </ul>
    </Modal>
  );
}

function DeleteProductModal({
  product,
  onClose,
  onDeleted,
  onError,
}: {
  product: Product;
  onClose: () => void;
  onDeleted: () => void;
  onError: (msg: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  return (
    <Modal title="Delete product" onClose={onClose}>
      <p className="text-sm text-muted-foreground">
        Are you sure you want to permanently delete <strong className="text-espresso-900">{product.name}</strong>? This
        cannot be undone.
      </p>
      {err && <p className="field-error mt-3">{err}</p>}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            setErr("");
            const res = deleteProduct(product.id);
            setBusy(false);
            if (!res.ok) {
              setErr(res.error);
              onError(res.error);
              return;
            }
            onDeleted();
          }}
          className="btn btn-md cursor-pointer border border-destructive/50 text-destructive hover:bg-destructive/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Deleting…" : "Delete product"}
        </button>
      </div>
    </Modal>
  );
}
