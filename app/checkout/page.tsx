"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart-provider";
import type { MapPoint } from "@/components/map-picker";
import { formatIDR } from "@/lib/format";
import { useLocale } from "@/lib/i18n";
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
  const { dict } = useLocale();

  const [method, setMethod] = useState<Method>("pickup");
  const [hour, setHour] = useState("");
  const [recipient, setRecipient] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [mapPoint, setMapPoint] = useState<MapPoint | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitAttempt, setSubmitAttempt] = useState(0);
  const errorKeysRef = useRef<string[]>([]);

  // After a rejected submit, land the user on the first problem instead of
  // leaving them at the submit button. Runs post-commit so the error nodes exist.
  useEffect(() => {
    if (submitAttempt === 0) return;
    const first =
      document.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      document.getElementById(errorKeysRef.current[0] ?? "");
    first?.focus();
  }, [submitAttempt]);

  const summary = useMemo(
    () =>
      lines.map((l) => ({
        key: l.key,
        name: l.name,
        variant: l.variantLabel ?? dict.cart.standard,
        note: l.note,
        qty: l.qty,
        total: l.qty * l.price,
      })),
    [lines, dict],
  );

  if (count === 0) {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center">
        <div className="flex flex-col items-center px-4 py-20 text-center">
          <div className="grid h-20 w-20 place-items-center rounded-full bg-cream-100">
            <StoreIcon className="h-9 w-9 text-espresso-500" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold text-espresso-900">
            {dict.checkout.nothingTitle}
          </h1>
          <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
            {dict.checkout.nothingBody}
          </p>
          <Link href="/" className="btn btn-primary btn-lg mt-7">
            {dict.cart.browseMenu}
          </Link>
        </div>
      </main>
    );
  }

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (method === "pickup") {
      if (!hour) next.hour = dict.checkout.errHour;
    } else {
      if (!recipient.trim()) next.recipient = dict.checkout.errRecipient;
      if (!phone.trim()) next.phone = dict.checkout.errPhone;
      if (!email.trim()) next.email = dict.checkout.errEmailRequired;
      else if (!EMAIL_RE.test(email.trim())) next.email = dict.checkout.errEmailInvalid;
      if (address.trim().length < 10) next.address = dict.checkout.errAddress;
      if (!mapPoint) next.mapPoint = dict.checkout.errMapPoint;
    }
    setErrors(next);
    errorKeysRef.current = Object.keys(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      setSubmitAttempt((n) => n + 1);
      return;
    }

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
      onClick={() => {
        setMethod(value);
        // Errors belong to the other method's fields; drop them on switch.
        setErrors({});
      }}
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
      <p className="section-kicker">{dict.checkout.kicker}</p>
      <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-espresso-900">
        {dict.checkout.title}
      </h1>

      <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-start">
        <div className="flex-1 space-y-6">
          {/* Delivery method */}
          <section>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-caramel-600">
              {dict.checkout.deliveryOption}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {methodCard("pickup", <StoreIcon className="h-5.5 w-5.5" />, dict.checkout.pickupTitle, dict.checkout.pickupSubtitle)}
              {methodCard("deliver", <ScooterIcon className="h-5.5 w-5.5" />, dict.checkout.deliverTitle, dict.checkout.deliverSubtitle)}
            </div>
          </section>

          {/* Pickup hour */}
          {method === "pickup" && (
            <section>
              <h2 className="mb-1 font-display text-base font-semibold text-espresso-900">
                {dict.checkout.pickupHour}
              </h2>
              <p className="mb-3 text-xs text-muted-foreground">
                {dict.checkout.pickupHourHint}
              </p>
              <div id="hour" tabIndex={-1} className="outline-none">
                <div className="flex flex-wrap gap-2">
                  {PICKUP_HOURS.map((h) => (
                    <Chip
                      key={h}
                      active={hour === formatHour(h)}
                      onClick={() => {
                        setHour(formatHour(h));
                        clearError("hour");
                      }}
                    >
                      {formatHour(h)}
                    </Chip>
                  ))}
                </div>
                {errors.hour && (
                  <p className="field-error" id="hour-error" role="alert">
                    {errors.hour}
                  </p>
                )}
              </div>
            </section>
          )}

          {/* Delivery form */}
          {method === "deliver" && (
            <section className="card space-y-5 p-6">
              <h2 className="font-display text-lg font-semibold text-espresso-900">
                {dict.checkout.deliveryDetails}
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label={dict.checkout.recipientLabel} htmlFor="recipient" error={errors.recipient}>
                  <Input
                    id="recipient"
                    type="text"
                    autoComplete="name"
                    required
                    value={recipient}
                    onChange={(e) => {
                      setRecipient(e.target.value);
                      clearError("recipient");
                    }}
                    placeholder={dict.checkout.recipientPlaceholder}
                    invalid={!!errors.recipient}
                  />
                </Field>
                <Field label={dict.checkout.phoneLabel} htmlFor="phone" error={errors.phone}>
                  <Input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      clearError("phone");
                    }}
                    placeholder={dict.checkout.phonePlaceholder}
                    invalid={!!errors.phone}
                  />
                </Field>
              </div>

              <Field label={dict.checkout.emailLabel} htmlFor="email" error={errors.email}>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearError("email");
                  }}
                  placeholder={dict.checkout.emailPlaceholder}
                  invalid={!!errors.email}
                />
              </Field>

              <Field label={dict.checkout.addressLabel} htmlFor="address" error={errors.address}>
                <Textarea
                  id="address"
                  autoComplete="street-address"
                  required
                  minLength={10}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    clearError("address");
                  }}
                  rows={3}
                  placeholder={dict.checkout.addressPlaceholder}
                  invalid={!!errors.address}
                />
              </Field>

              <div id="mapPoint" tabIndex={-1} className="outline-none">
                <span className="field-label">{dict.checkout.mapPoint}</span>
                <p className="-mt-1 mb-3 text-xs text-muted-foreground">
                  {dict.checkout.mapPointHint}
                </p>
                <MapPicker
                  point={mapPoint}
                  onChange={(point) => {
                    setMapPoint(point);
                    clearError("mapPoint");
                  }}
                />
                {errors.mapPoint && (
                  <p className="field-error" id="mapPoint-error" role="alert">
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
            {dict.checkout.orderSummary}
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
                  {item.note && (
                    <span className="block text-xs italic text-muted-foreground">
                      “{item.note}”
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
            <span className="font-display font-semibold text-espresso-900">{dict.cart.total}</span>
            <span className="font-display font-semibold text-caramel-600">
              {formatIDR(subtotal)}
            </span>
          </div>
          <Button type="submit" size="lg" className="mt-6 w-full">
            {dict.checkout.continueToPayment}
            <ArrowRightIcon className="h-4 w-4" />
          </Button>
          <Link
            href="/cart"
            className="mt-3 block text-center text-sm font-semibold text-espresso-600 underline-offset-4 transition hover:text-espresso-900 hover:underline"
          >
            {dict.checkout.backToCart}
          </Link>
        </Card>
      </form>
    </main>
  );
}
