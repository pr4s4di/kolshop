"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldError, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SectionHeading } from "@/components/section-heading";
import { cn } from "@/lib/utils";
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
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          kicker="Ordal"
          title="Products"
          description="Manage the menu: drinks, prices, factors, and add-ons."
        />
        <div className="flex gap-2.5">
          <Button variant="outline" onClick={() => setCatModal(true)}>
            Categories
          </Button>
          <Button onClick={() => setModal({ mode: "create" })}>
            <PlusIcon />
            New product
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {products.length === 0 ? (
        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BeanIcon />
              </EmptyMedia>
              <EmptyTitle>No products yet</EmptyTitle>
              <EmptyDescription>Add your first product to start building the menu.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" onClick={() => setModal({ mode: "create" })}>
                <PlusIcon />
                New product
              </Button>
            </EmptyContent>
          </Empty>
        </Card>
      ) : (
        <Card>
          <CardContent>
            <Table className="responsive-table md:min-w-[760px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Variants</TableHead>
                  <TableHead>Add-ons</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell data-label="Name">
                      <div className="flex items-center gap-3">
                        <div className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted text-muted-foreground">
                          {p.image ? (
                            <Image
                              src={p.image}
                              alt={p.name}
                              fill
                              sizes="44px"
                              className="object-cover"
                              unoptimized={isUnoptimizedImage(p.image)}
                            />
                          ) : (
                            <CupIcon className="size-5" />
                          )}
                        </div>
                        <span className="font-semibold text-foreground">{p.name}</span>
                      </div>
                    </TableCell>
                    <TableCell data-label="Category" className="text-muted-foreground">
                      {categoryById.get(p.categoryId)?.name ?? p.categoryId}
                    </TableCell>
                    <TableCell data-label="Price" className="font-medium">
                      {formatIDR(p.price)}
                    </TableCell>
                    <TableCell data-label="Variants">
                      <div className="flex flex-wrap gap-1.5">
                        {p.variants.length === 0 ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          p.variants.map((v) => (
                            <Badge key={v.id} variant="secondary">
                              {v.label}
                              {v.price > 0 ? ` · ${formatIDR(v.price)}` : ""}
                            </Badge>
                          ))
                        )}
                      </div>
                    </TableCell>
                    <TableCell data-label="Add-ons">
                      <div className="flex flex-wrap gap-1.5">
                        {p.addOns.length === 0 ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          p.addOns.map((a) => (
                            <Badge key={a.id} variant="outline">
                              {a.label} · {formatIDR(a.price)}
                            </Badge>
                          ))
                        )}
                      </div>
                    </TableCell>
                    <TableCell data-label="Status">
                      <Badge
                        variant="outline"
                        className={cn(
                          "border-transparent",
                          p.active ? "bg-success/10 text-success" : "bg-muted text-muted-foreground",
                        )}
                      >
                        {p.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell data-label="Actions">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setModal({ mode: "edit", product: p })}>
                          <EditIcon />
                          Edit
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => setConfirmDelete(p)}>
                          <TrashIcon />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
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
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="product-name">Name</FieldLabel>
            <Input
              id="product-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Espresso"
            />
          </Field>

          <Field data-invalid={uploadError ? true : undefined}>
            <FieldLabel htmlFor="product-image">Product Photo</FieldLabel>
            <div className="flex flex-col gap-3">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "relative flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed p-4 transition-colors sm:flex-row",
                  isDragging ? "border-primary bg-primary/5" : "border-border bg-muted/40 hover:bg-muted/60",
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

                <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-muted text-muted-foreground">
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
                    <CupIcon className="size-6" />
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <Button
                      type="button"
                      variant="outline"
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
                        <TrashIcon />
                        Remove photo
                      </Button>
                    )}

                    {uploadInfo && <Badge variant="secondary">{uploadInfo}</Badge>}
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Drag & drop PNG, JPEG, or WebP, or click to upload
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <Label htmlFor="product-image" className="text-xs font-medium text-muted-foreground">
                  Or enter image URL / static path
                </Label>
                <Input
                  id="product-image"
                  value={form.image}
                  onChange={(e) => {
                    setForm({ ...form, image: e.target.value });
                    setUploadInfo("");
                  }}
                  placeholder="/images/menu/espresso.png or https://..."
                />
              </div>
            </div>
            {uploadError ? <FieldError>{uploadError}</FieldError> : null}
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="product-category">Category</FieldLabel>
              <NativeSelect
                id="product-category"
                className="w-full"
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              >
                <NativeSelectOption value="" disabled>
                  Select category
                </NativeSelectOption>
                {categoryOptions.map((c) => (
                  <NativeSelectOption key={c.id} value={c.id}>
                    {c.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="product-price">Price (IDR)</FieldLabel>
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

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <FieldTitle>Variants</FieldTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setForm({ ...form, variants: [...form.variants, { label: "", price: "" }] })}
              >
                <PlusIcon />
                Add variant
              </Button>
            </div>
            {form.variants.length === 0 && <p className="text-sm text-muted-foreground">No variants yet.</p>}
            <div className="flex flex-col gap-2.5">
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
                    className="w-28 shrink-0"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Remove variant row"
                    onClick={() => setForm({ ...form, variants: form.variants.filter((_, j) => j !== i) })}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <XIcon />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <FieldTitle>Add-ons</FieldTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setForm({ ...form, addOns: [...form.addOns, { label: "", price: "" }] })}
              >
                <PlusIcon />
                Add row
              </Button>
            </div>
            {form.addOns.length === 0 && <p className="text-sm text-muted-foreground">No add-ons yet.</p>}
            <div className="flex flex-col gap-2.5">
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
                    className="w-28 shrink-0"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Remove add-on row"
                    onClick={() => setForm({ ...form, addOns: form.addOns.filter((_, j) => j !== i) })}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <XIcon />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {editing && (
            <Field orientation="horizontal" className="items-center">
              <Checkbox
                id="product-active"
                checked={form.active}
                onCheckedChange={(checked) => setForm({ ...form, active: checked })}
              />
              <FieldLabel htmlFor="product-active" className="cursor-pointer font-semibold">
                Product is active
              </FieldLabel>
            </Field>
          )}
        </FieldGroup>

        <FieldError>{formError}</FieldError>

        <div className="flex justify-end gap-3 pt-1">
          <Button type="button" variant="outline" onClick={onClose}>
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

      <FieldError className="mt-3">{error}</FieldError>

      <ul className="mt-5 flex flex-col gap-2.5">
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
            <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-foreground">
              <Checkbox checked={c.active} onCheckedChange={() => toggleActive(c)} />
              Active
            </label>
            {pendingDelete === c.id ? (
              <div className="flex items-center gap-1.5">
                <Button variant="destructive" size="sm" onClick={() => confirmDelete(c)}>
                  Confirm
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPendingDelete(null)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button variant="destructive" size="sm" onClick={() => setPendingDelete(c.id)}>
                <TrashIcon />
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
        Are you sure you want to permanently delete <strong className="text-foreground">{product.name}</strong>? This
        cannot be undone.
      </p>
      <FieldError className="mt-3">{err}</FieldError>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="destructive"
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
        >
          {busy ? "Deleting…" : "Delete product"}
        </Button>
      </div>
    </Modal>
  );
}
