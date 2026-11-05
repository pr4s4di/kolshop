"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart-provider";
import type { MapPoint } from "@/components/map-picker";
import { formatIDR } from "@/lib/format";
import {
  PICKUP_HOURS,
  formatHour,
  saveDraft,
  type DeliveryInfo,
} from "@/lib/order";
import { ArrowRightIcon, MapPinIcon, ScooterIcon, StoreIcon } from "@/components/icons";
import { Button, Card, Chip, Field, Input, Textarea, cn } from "@/components/ui";

// leaflet touches `window` at module scope, so it must never load on the server.
const MapPicker = dynamic(
  () => import("@/components/map-picker").then((m) => m.MapPicker),
  { ssr: false },
);

type Method = "pickup" | "deliver";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CheckoutPage() {
  const router = useRouter();
  const { lines, subtotal, count } = useCart();

  const [method, setMethod] = useState<Method>("pickup");
  const [hour, setHour] = useState("");
  const [recipient, setRecipient] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [mapPoint, setMapPoint] = useState<MapPoint | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const summary = useMemo(
    () =>
      lines.map((l) => ({
        key: l.key,
        name: l.name,
        variant: l.variantLabel,
        qty: l.qty,
        total: l.qty * l.price,
      })),
    [lines],
  );

  if (count === 0) {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center">
        <div className="flex flex-col items-center px-4 py-20 text-center">
          <div className="grid h-20 w-20 place-items-center rounded-full bg-cream-100">
            <StoreIcon className="h-9 w-9 text-espresso-500" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold text-espresso-900">
            Nothing to check out
          </h1>
          <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
            Your cart is empty — add some drinks first.
          </p>
          <Link href="/" className="mt-7">
            <Button size="lg">Browse Menu</Button>
          </Link>
        </div>
      </main>
    );
  }

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (method === "pickup") {
      if (!hour) next.hour = "Please choose a pickup hour.";
    } else {
      if (!recipient.trim()) next.recipient = "Recipient name is required.";
      if (!phone.trim()) next.phone = "Phone number is required.";
      if (!email.trim()) next.email = "Email is required.";
      else if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address.";
      if (address.trim().length < 10) next.address = "Enter your full address (min. 10 characters).";
      if (!mapPoint) next.mapPoint = "Pin your delivery point on the map.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const delivery: DeliveryInfo =
      method === "pickup"
        ? { method: "pickup", hour }
        : {
            method: "deliver",
            recipient: recipient.trim(),
            phone: phone.trim(),
            email: email.trim(),
            address: address.trim(),
            mapPoint: mapPoint!,
          };

    saveDraft({ items: lines, subtotal, delivery, createdAt: new Date().toISOString() });
    router.push("/payment");
  };

  const methodCard = (value: Method, icon: React.ReactNode, title: string, subtitle: string) => (
    <button
      type="button"
      onClick={() => setMethod(value)}
      aria-pressed={method === value}
      className={cn(
        "flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200",
        method === value
          ? "border-espresso-500 bg-cream-100 shadow-[0_0_0_4px_rgb(124_74_33/0.12)]"
          : "border-espresso-200 bg-white hover:border-espresso-400 hover:bg-cream-50",
      )}
    >
      <span
        className={cn(
          "grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors",
          method === value ? "bg-espresso-500 text-white" : "bg-cream-100 text-espresso-600",
        )}
      >
        {icon}
      </span>
      <span>
        <span className="block font-display text-base font-semibold text-espresso-900">{title}</span>
        <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{subtitle}</span>
      </span>
    </button>
  );

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <p className="section-kicker">Almost there</p>
      <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-espresso-900">
        Checkout
      </h1>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-start">
        <div className="flex-1 space-y-6">
          {/* Delivery method */}
          <section>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-caramel-600">
              Delivery Option
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {methodCard("pickup", <StoreIcon className="h-5.5 w-5.5" />, "Pick Up", "Grab it at our store · 09:00–21:00")}
              {methodCard("deliver", <ScooterIcon className="h-5.5 w-5.5" />, "Deliver to My Address", "We bring it to your door")}
            </div>
          </section>

          {/* Pickup hour */}
          {method === "pickup" && (
            <section>
              <h2 className="mb-1 font-display text-base font-semibold text-espresso-900">
                Pick Up Hour
              </h2>
              <p className="mb-3 text-xs text-muted-foreground">
                Available hourly between 09:00 and 21:00.
              </p>
              <div className="flex flex-wrap gap-2">
                {PICKUP_HOURS.map((h) => (
                  <Chip
                    key={h}
                    active={hour === formatHour(h)}
                    onClick={() => setHour(formatHour(h))}
                  >
                    {formatHour(h)}
                  </Chip>
                ))}
              </div>
              {errors.hour && <p className="field-error">{errors.hour}</p>}
            </section>
          )}

          {/* Delivery form */}
          {method === "deliver" && (
            <section className="card space-y-5 p-6">
              <h2 className="font-display text-lg font-semibold text-espresso-900">
                Delivery Details
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Recipient Name" htmlFor="recipient" error={errors.recipient}>
                  <Input
                    id="recipient"
                    type="text"
                    autoComplete="name"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="e.g. Budi Santoso"
                    invalid={!!errors.recipient}
                  />
                </Field>
                <Field label="Phone Number" htmlFor="phone" error={errors.phone}>
                  <Input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 0812 3456 7890"
                    invalid={!!errors.phone}
                  />
                </Field>
              </div>

              <Field label="Email" htmlFor="email" error={errors.email}>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  invalid={!!errors.email}
                />
              </Field>

              <Field label="Full Address" htmlFor="address" error={errors.address}>
                <Textarea
                  id="address"
                  autoComplete="street-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  rows={3}
                  placeholder="Street name, building/unit, district, city, province, postal code"
                  invalid={!!errors.address}
                />
              </Field>

              <div>
                <span className="field-label">Map Point</span>
                <p className="-mt-1 mb-3 text-xs text-muted-foreground">
                  Pin the exact delivery point on the map.
                </p>
                <MapPicker point={mapPoint} onChange={setMapPoint} />
                {errors.mapPoint && (
                  <p className="field-error">
                    <MapPinIcon className="h-3.5 w-3.5" />
                    {errors.mapPoint}
                  </p>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Order summary */}
        <Card className="w-full shrink-0 p-6 lg:w-80">
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-caramel-600">
            Order Summary
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            {summary.map((item) => (
              <li key={item.key} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-espresso-900">
                    {item.name}
                  </span>
                  {item.variant && (
                    <span className="text-xs text-muted-foreground">
                      {item.variant} · ×{item.qty}
                    </span>
                  )}
                </span>
                <span className="whitespace-nowrap font-medium text-espresso-800">
                  {formatIDR(item.total)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-espresso-100 pt-4 text-lg">
            <span className="font-display font-semibold text-espresso-900">Total</span>
            <span className="font-display font-semibold text-caramel-600">
              {formatIDR(subtotal)}
            </span>
          </div>
          <Button type="submit" size="lg" className="mt-6 w-full">
            Continue to Payment
            <ArrowRightIcon className="h-4 w-4" />
          </Button>
          <Link
            href="/cart"
            className="mt-3 block text-center text-sm font-semibold text-espresso-600 underline-offset-4 transition hover:text-espresso-900 hover:underline"
          >
            Back to cart
          </Link>
        </Card>
      </form>
    </main>
  );
}
