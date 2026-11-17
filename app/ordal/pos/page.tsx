"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { isUnoptimizedImage } from "@/lib/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { SectionHeading } from "@/components/section-heading";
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
  { id: "cash", label: "Cash", icon: <WalletIcon /> },
  { id: "card", label: "Card", icon: <CardIcon /> },
  { id: "qris", label: "QRIS", icon: <QrisIcon /> },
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
    <div className="flex flex-col gap-8">
      <SectionHeading kicker="Ordal" title="Point of Sale" description="Build an order and charge the customer." />

      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        {/* Left: menu */}
        <div>
          <div className="relative mb-4">
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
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
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CupIcon />
                  </EmptyMedia>
                  <EmptyTitle>No products found</EmptyTitle>
                  <EmptyDescription>Try a different search term, or add products in the Products page.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filtered.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-slot="pos-product"
                  onClick={() => addProduct(p)}
                  className="cursor-pointer rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Card size="sm" className="h-full transition-shadow hover:shadow-cozy-lg">
                    <CardContent className="flex gap-3">
                      <div className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted text-muted-foreground">
                        {p.image ? (
                          <Image
                            src={p.image}
                            alt={p.name}
                            fill
                            sizes="56px"
                            className="object-cover"
                            unoptimized={isUnoptimizedImage(p.image)}
                          />
                        ) : (
                          <CupIcon className="size-6" />
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <p className="line-clamp-2 font-display text-base font-semibold text-foreground">{p.name}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-primary">{formatIDR(p.price)}</p>
                          <Badge variant="secondary" className="text-[10px] font-bold uppercase tracking-wide">
                            {categoryById.get(p.categoryId)?.name ?? p.categoryId}
                          </Badge>
                        </div>
                        {p.variants.length > 0 && (
                          <p className="truncate text-xs text-muted-foreground">
                            {p.variants.map((v) => v.label).join(" · ")}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: order panel */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl">Current order</CardTitle>
              {lines.length > 0 && (
                <CardAction>
                  <Button variant="outline" size="sm" onClick={() => setLines([])}>
                    <TrashIcon />
                    Clear
                  </Button>
                </CardAction>
              )}
            </CardHeader>
            <CardContent>
              {done ? (
                <div className="py-6 text-center">
                  <span className="mx-auto grid size-16 place-items-center rounded-full bg-success/10 text-success">
                    <CheckIcon className="size-8" />
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-semibold text-foreground">Order created</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Order <span className="font-bold text-foreground">{done.number}</span> · {formatIDR(done.total)}
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Button onClick={reset}>New order</Button>
                    <Button variant="outline" nativeButton={false} render={<Link href="/ordal/transactions" />}>
                      View transactions
                    </Button>
                  </div>
                </div>
              ) : lines.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CupIcon />
                    </EmptyMedia>
                    <EmptyTitle>No items yet</EmptyTitle>
                    <EmptyDescription>Tap a product on the left to start an order.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <ul data-slot="pos-order-lines" className="flex flex-col gap-4">
                  {lines.map((l) => {
                    const product = productById.get(l.productId);
                    return (
                      <li key={l.key} className="rounded-2xl border border-border bg-background p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <div className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
                              {product?.image ? (
                                <Image
                                  src={product.image}
                                  alt={l.name}
                                  fill
                                  sizes="40px"
                                  className="object-cover"
                                  unoptimized={isUnoptimizedImage(product.image)}
                                />
                              ) : (
                                <CupIcon className="size-5" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-foreground">{l.name}</p>
                              {product && product.variants.length > 0 && (
                                <ToggleGroup
                                  aria-label={`Variant for ${l.name}`}
                                  variant="outline"
                                  size="sm"
                                  spacing={2}
                                  className="mt-2 flex w-full flex-wrap gap-1.5"
                                  value={[l.variantId ?? ""]}
                                  onValueChange={(next) => {
                                    const variant = product.variants.find((v) => v.id === next[0]);
                                    if (!variant) return;
                                    updateLine(l.key, {
                                      variantId: variant.id,
                                      variantLabel: variant.label,
                                      variantPrice: variant.price,
                                    });
                                  }}
                                >
                                  {product.variants.map((v) => (
                                    <ToggleGroupItem key={v.id} value={v.id} className="px-3 text-xs">
                                      {v.label}
                                      {v.price > 0 ? ` +${formatIDR(v.price)}` : ""}
                                    </ToggleGroupItem>
                                  ))}
                                </ToggleGroup>
                              )}
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Remove ${l.name}`}
                            onClick={() => setLines((prev) => prev.filter((x) => x.key !== l.key))}
                            className="shrink-0 text-muted-foreground hover:text-destructive"
                          >
                            <XIcon />
                          </Button>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              aria-label="Decrease quantity"
                              onClick={() => updateLine(l.key, { qty: Math.max(1, l.qty - 1) })}
                            >
                              <MinusIcon />
                            </Button>
                            <span className="w-8 text-center font-bold text-foreground">{l.qty}</span>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              aria-label="Increase quantity"
                              onClick={() => updateLine(l.key, { qty: l.qty + 1 })}
                            >
                              <PlusIcon />
                            </Button>
                          </div>
                          <p className="font-bold text-foreground">{formatIDR(lineTotal(l))}</p>
                        </div>

                        {product && product.addOns.length > 0 && (
                          <ToggleGroup
                            multiple
                            aria-label={`Add-ons for ${l.name}`}
                            variant="outline"
                            size="sm"
                            spacing={2}
                            className="mt-3 flex w-full flex-wrap gap-1.5"
                            value={l.addOns.map((a) => a.id)}
                            onValueChange={(next) =>
                              updateLine(l.key, {
                                addOns: product.addOns.filter((a) => next.includes(a.id)),
                              })
                            }
                          >
                            {product.addOns.map((a) => (
                              <ToggleGroupItem key={a.id} value={a.id} className="px-3 text-xs">
                                {a.label} · {formatIDR(a.price)}
                              </ToggleGroupItem>
                            ))}
                          </ToggleGroup>
                        )}

                        <Input
                          aria-label={`Note for ${l.name}`}
                          value={l.note}
                          onChange={(e) => updateLine(l.key, { note: e.target.value })}
                          placeholder="Note (optional)"
                          className="mt-3"
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {!done && (
            <Card>
              <CardContent>
                {bothEnabled ? (
                  <div className="mb-4">
                    <p className="mb-2 text-sm font-medium">Fulfillment</p>
                    <ToggleGroup
                      aria-label="Fulfillment"
                      variant="outline"
                      spacing={2}
                      className="grid w-full grid-cols-2 gap-2"
                      value={[effectiveFulfillment]}
                      onValueChange={(next) => {
                        const choice = next[0];
                        if (choice === "pickup" || choice === "delivery") setFulfillment(choice);
                      }}
                    >
                      {(["pickup", "delivery"] as Fulfillment[]).map((f) => (
                        <ToggleGroupItem key={f} value={f} className="h-auto px-2 py-2.5 text-xs font-semibold">
                          {f === "delivery" ? "Delivery" : "Pickup"}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  </div>
                ) : (
                  <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {effectiveFulfillment === "delivery" ? "Delivery order" : "Pickup order"}
                  </p>
                )}
                <p className="mb-2 text-sm font-medium">Payment method</p>
                <ToggleGroup
                  aria-label="Payment method"
                  variant="outline"
                  spacing={2}
                  className="grid w-full grid-cols-3 gap-2"
                  value={[payment]}
                  onValueChange={(next) => {
                    const choice = next[0];
                    if (choice === "cash" || choice === "card" || choice === "qris") setPayment(choice);
                  }}
                >
                  {PAYMENTS.map((pm) => (
                    <ToggleGroupItem
                      key={pm.id}
                      value={pm.id}
                      className="h-auto flex-col gap-1.5 px-2 py-3 text-xs font-semibold"
                    >
                      {pm.icon}
                      {pm.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>

                <Separator className="my-5" />

                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted-foreground">Total</span>
                  <span className="font-display text-2xl font-semibold text-foreground">{formatIDR(total)}</span>
                </div>

                {error && <FieldError className="mt-3">{error}</FieldError>}

                <Button
                  size="lg"
                  className="mt-4 w-full"
                  disabled={lines.length === 0 || submitting}
                  onClick={() => void submitOrder()}
                >
                  {submitting ? "Creating order…" : "Create order"}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
