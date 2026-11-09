"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { isUnoptimizedImage } from "@/lib/image";
import { Button, Card, Chip, EmptyState, Input, SectionHeading, cn } from "@/components/ui";
import { CardIcon, CheckIcon, CupIcon, MinusIcon, PlusIcon, TrashIcon, WalletIcon, XIcon } from "@/components/icons";
import { NoAccess, QrisIcon, SearchIcon, useCurrentUser } from "../_shared";
import {
  createOrder,
  getSettings,
  hasCapability,
  listCategories,
  listProducts,
  type AddOn,
  type Fulfillment,
  type PaymentMethod,
  type Product,
  type Transaction,
} from "@/lib/db";
import { formatIDR } from "@/lib/format";

type PosLine = {
  key: string;
  productId: string;
  name: string;
  variantId?: string;
  variantLabel?: string;
  variantPrice: number;
  unitPrice: number;
  qty: number;
  addOns: AddOn[];
  note: string;
};

const PAYMENTS: Array<{ id: PaymentMethod; label: string; icon: ReactNode }> = [
  { id: "cash", label: "Cash", icon: <WalletIcon className="h-4 w-4" /> },
  { id: "card", label: "Card", icon: <CardIcon className="h-4 w-4" /> },
  { id: "qris", label: "QRIS", icon: <QrisIcon className="h-4 w-4" /> },
];

export default function PosPage() {
  const user = useCurrentUser();
  const canUse = user !== null && hasCapability(user, "pos.create");

  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<PosLine[]>([]);
  const [payment, setPayment] = useState<PaymentMethod>("cash");
  const settings = getSettings();
  const deliveryEnabled = settings.deliveryEnabled;
  const pickupEnabled = settings.pickupEnabled;
  const bothEnabled = deliveryEnabled && pickupEnabled;
  const [fulfillment, setFulfillment] = useState<Fulfillment>(() => (pickupEnabled ? "pickup" : "delivery"));
  const [done, setDone] = useState<Transaction | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!canUse) return <NoAccess feature="the point of sale (pos.create)" />;

  const products = listProducts().filter((p) => p.active);
  const productById = new Map(products.map((p) => [p.id, p]));
  const categoryById = new Map(listCategories().map((c) => [c.id, c]));
  const effectiveFulfillment: Fulfillment = bothEnabled
    ? fulfillment
    : pickupEnabled
      ? "pickup"
      : "delivery";

  const query = search.trim().toLowerCase();
  const filtered = query ? products.filter((p) => p.name.toLowerCase().includes(query)) : products;

  const addProduct = (p: Product) => {
    const variant = p.variants[0];
    setLines((prev) => [
      ...prev,
      {
        key: crypto.randomUUID(),
        productId: p.id,
        name: p.name,
        variantId: variant?.id,
        variantLabel: variant?.label,
        variantPrice: variant?.price ?? 0,
        unitPrice: p.price,
        qty: 1,
        addOns: [],
        note: "",
      },
    ]);
  };

  const updateLine = (key: string, patch: Partial<PosLine>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const lineTotal = (l: PosLine) => (l.unitPrice + l.variantPrice + l.addOns.reduce((s, a) => s + a.price, 0)) * l.qty;
  const total = lines.reduce((s, l) => s + lineTotal(l), 0);

  const submitOrder = async () => {
    if (!user || lines.length === 0) return;
    setSubmitting(true);
    setError("");
    const res = await createOrder({
      items: lines.map((l) => ({
        productId: l.productId,
        name: l.name,
        variantId: l.variantId,
        variantLabel: l.variantLabel,
        variantPrice: l.variantPrice,
        qty: l.qty,
        unitPrice: l.unitPrice,
        addOns: l.addOns,
        note: l.note || undefined,
      })),
      paymentMethod: payment,
      fulfillment: effectiveFulfillment,
      cashier: { id: user.id, name: user.name },
    });
    setSubmitting(false);
    if (res.ok) setDone(res.value);
    else setError(res.error);
  };

  const reset = () => {
    setLines([]);
    setPayment("cash");
    setDone(null);
    setError("");
  };

  return (
    <div className="space-y-8">
      <SectionHeading kicker="Ordal" title="Point of Sale" description="Build an order and charge the customer." />

      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        {/* Left: menu */}
        <div>
          <div className="relative mb-4">
            <SearchIcon className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-300" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products…"
              className="pl-11"
              aria-label="Search products"
            />
          </div>
          {filtered.length === 0 ? (
            <Card>
              <EmptyState
                icon={<CupIcon className="h-9 w-9" />}
                title="No products found"
                body="Try a different search term, or add products in the Products page."
              />
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p) => (
                <button key={p.id} type="button" onClick={() => addProduct(p)} className="card card-hover flex cursor-pointer gap-3 p-4 text-left">
                  <div className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-cream-100 to-espresso-200/50 text-espresso-500">
                    {p.image ? (
                      <Image src={p.image} alt={p.name} fill sizes="56px" className="object-cover" unoptimized={isUnoptimizedImage(p.image)} />
                    ) : (
                      <CupIcon className="h-6 w-6" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate font-display text-base font-semibold text-espresso-900">{p.name}</p>
                      <span className="shrink-0 rounded-full bg-cream-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-espresso-600">
                        {categoryById.get(p.categoryId)?.name ?? p.categoryId}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-caramel-600">{formatIDR(p.price)}</p>
                    {p.variants.length > 0 && (
                      <p className="mt-1 truncate text-xs text-muted-foreground">{p.variants.map((v) => v.label).join(" · ")}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: order panel */}
        <div className="space-y-4">
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-espresso-900">Current order</h2>
              {lines.length > 0 && (
                <Button variant="secondary" size="sm" onClick={() => setLines([])}>
                  <TrashIcon className="h-4 w-4" />
                  Clear
                </Button>
              )}
            </div>

            {done ? (
              <div className="py-6 text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/10 text-success">
                  <CheckIcon className="h-8 w-8" />
                </span>
                <h3 className="mt-4 font-display text-2xl font-semibold text-espresso-900">Order created</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Order <span className="font-bold text-espresso-800">{done.number}</span> · {formatIDR(done.total)}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button onClick={reset}>New order</Button>
                  <Link href="/ordal/transactions" className="btn btn-secondary btn-md">
                    View transactions
                  </Link>
                </div>
              </div>
            ) : lines.length === 0 ? (
              <EmptyState
                icon={<CupIcon className="h-9 w-9" />}
                title="No items yet"
                body="Tap a product on the left to start an order."
              />
            ) : (
              <ul className="space-y-4">
                {lines.map((l) => {
                  const product = productById.get(l.productId);
                  return (
                    <li key={l.key} className="rounded-2xl border border-border bg-background p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br from-cream-100 to-espresso-200/50 text-espresso-500">
                            {product?.image ? (
                              <Image src={product.image} alt={l.name} fill sizes="40px" className="object-cover" unoptimized={isUnoptimizedImage(product.image)} />
                            ) : (
                              <CupIcon className="h-5 w-5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-espresso-900">{l.name}</p>
                            {product && product.variants.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {product.variants.map((v) => (
                                  <Chip
                                    key={v.id}
                                    active={l.variantId === v.id}
                                    className="px-3 py-1 text-xs"
                                    onClick={() =>
                                      updateLine(l.key, { variantId: v.id, variantLabel: v.label, variantPrice: v.price })
                                    }
                                  >
                                    {v.label}
                                    {v.price > 0 ? ` +${formatIDR(v.price)}` : ""}
                                  </Chip>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${l.name}`}
                          onClick={() => setLines((prev) => prev.filter((x) => x.key !== l.key))}
                          className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border border-espresso-200 text-espresso-700 transition-colors hover:border-destructive/50 hover:text-destructive"
                        >
                          <XIcon className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => updateLine(l.key, { qty: Math.max(1, l.qty - 1) })}
                            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-espresso-200 text-espresso-700 transition-colors hover:border-espresso-400 hover:bg-cream-50"
                          >
                            <MinusIcon className="h-4 w-4" />
                          </button>
                          <span className="w-8 text-center font-bold text-espresso-900">{l.qty}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => updateLine(l.key, { qty: l.qty + 1 })}
                            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-espresso-200 text-espresso-700 transition-colors hover:border-espresso-400 hover:bg-cream-50"
                          >
                            <PlusIcon className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="font-bold text-espresso-900">{formatIDR(lineTotal(l))}</p>
                      </div>

                      {product && product.addOns.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {product.addOns.map((a) => {
                            const active = l.addOns.some((x) => x.id === a.id);
                            return (
                              <Chip
                                key={a.id}
                                active={active}
                                className="px-3 py-1 text-xs"
                                onClick={() =>
                                  updateLine(l.key, {
                                    addOns: active ? l.addOns.filter((x) => x.id !== a.id) : [...l.addOns, a],
                                  })
                                }
                              >
                                {active ? "+" : ""}
                                {a.label} · {formatIDR(a.price)}
                              </Chip>
                            );
                          })}
                        </div>
                      )}

                      <Input
                        aria-label={`Note for ${l.name}`}
                        value={l.note}
                        onChange={(e) => updateLine(l.key, { note: e.target.value })}
                        placeholder="Note (optional)"
                        className="mt-3 px-3.5 py-2 text-sm"
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {!done && (
            <Card className="p-5 sm:p-6">
              {bothEnabled ? (
                <div className="mb-4">
                  <p className="field-label">Fulfillment</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(["pickup", "delivery"] as Fulfillment[]).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFulfillment(f)}
                        aria-pressed={effectiveFulfillment === f}
                        className={cn(
                          "flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border px-2 py-2.5 text-xs font-semibold transition-all duration-200",
                          effectiveFulfillment === f
                            ? "border-espresso-900 bg-espresso-900 text-cream-50 shadow-sm"
                            : "border-espresso-200 bg-white text-espresso-700 hover:border-espresso-400 hover:bg-cream-50",
                        )}
                      >
                        {f === "delivery" ? "Delivery" : "Pickup"}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {effectiveFulfillment === "delivery" ? "Delivery order" : "Pickup order"}
                </p>
              )}
              <p className="field-label">Payment method</p>
              <div className="grid grid-cols-3 gap-2">
                {PAYMENTS.map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPayment(pm.id)}
                    aria-pressed={payment === pm.id}
                    className={cn(
                      "flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-semibold transition-all duration-200",
                      payment === pm.id
                        ? "border-espresso-900 bg-espresso-900 text-cream-50 shadow-sm"
                        : "border-espresso-200 bg-white text-espresso-700 hover:border-espresso-400 hover:bg-cream-50",
                    )}
                  >
                    {pm.icon}
                    {pm.label}
                  </button>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <span className="text-sm font-semibold text-muted-foreground">Total</span>
                <span className="font-display text-2xl font-semibold text-espresso-900">{formatIDR(total)}</span>
              </div>

              {error && <p className="field-error mt-3">{error}</p>}

              <Button size="lg" className="mt-4 w-full" disabled={lines.length === 0 || submitting} onClick={() => void submitOrder()}>
                {submitting ? "Creating order…" : "Create order"}
              </Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
