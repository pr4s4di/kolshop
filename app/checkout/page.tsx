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
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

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
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <StoreIcon />
            </EmptyMedia>
            <EmptyTitle role="heading" aria-level={1}>
              {dict.checkout.nothingTitle}
            </EmptyTitle>
            <EmptyDescription>{dict.checkout.nothingBody}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="lg" nativeButton={false} render={<Link href="/" />}>
              {dict.cart.browseMenu}
            </Button>
          </EmptyContent>
        </Empty>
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
          ? "border-primary bg-muted ring-4 ring-primary/15"
          : "border-border bg-card hover:border-primary/40 hover:bg-muted/50",
      )}
    >
      <span
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-full transition-colors",
          method === value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        {icon}
      </span>
      <span>
        <span className="block font-display text-base font-semibold text-foreground">{title}</span>
        <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{subtitle}</span>
      </span>
    </button>
  );

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <SectionHeading kicker={dict.checkout.kicker} title={dict.checkout.title} />

      <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-start">
        <div className="flex flex-1 flex-col gap-6">
          {/* Delivery method */}
          <section>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-primary">
              {dict.checkout.deliveryOption}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {methodCard("pickup", <StoreIcon className="size-5.5" />, dict.checkout.pickupTitle, dict.checkout.pickupSubtitle)}
              {methodCard("deliver", <ScooterIcon className="size-5.5" />, dict.checkout.deliverTitle, dict.checkout.deliverSubtitle)}
            </div>
          </section>

          {/* Pickup hour */}
          {method === "pickup" && (
            <section>
              <h2 className="mb-1 font-display text-base font-semibold text-foreground">
                {dict.checkout.pickupHour}
              </h2>
              <p className="mb-3 text-xs text-muted-foreground">
                {dict.checkout.pickupHourHint}
              </p>
              <Field
                id="hour"
                tabIndex={-1}
                data-invalid={errors.hour ? true : undefined}
                className="outline-none"
              >
                <ToggleGroup
                  value={hour ? [hour] : []}
                  onValueChange={(next) => {
                    if (!next[0]) return;
                    setHour(next[0]);
                    clearError("hour");
                  }}
                  spacing={2}
                  variant="outline"
                  aria-label={dict.checkout.pickupHour}
                  className="flex-wrap"
                >
                  {PICKUP_HOURS.map((h) => (
                    <ToggleGroupItem
                      key={h}
                      value={formatHour(h)}
                      className="rounded-full px-3.5 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                    >
                      {formatHour(h)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                {errors.hour ? <FieldError id="hour-error">{errors.hour}</FieldError> : null}
              </Field>
            </section>
          )}

          {/* Delivery form */}
          {method === "deliver" && (
            <Card>
              <CardHeader>
                <CardTitle role="heading" aria-level={2}>
                  {dict.checkout.deliveryDetails}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <FieldGroup>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field data-invalid={errors.recipient ? true : undefined}>
                      <FieldLabel htmlFor="recipient">{dict.checkout.recipientLabel}</FieldLabel>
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
                        aria-invalid={errors.recipient ? true : undefined}
                        aria-describedby={errors.recipient ? "recipient-error" : undefined}
                      />
                      {errors.recipient ? (
                        <FieldError id="recipient-error">{errors.recipient}</FieldError>
                      ) : null}
                    </Field>
                    <Field data-invalid={errors.phone ? true : undefined}>
                      <FieldLabel htmlFor="phone">{dict.checkout.phoneLabel}</FieldLabel>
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
                        aria-invalid={errors.phone ? true : undefined}
                        aria-describedby={errors.phone ? "phone-error" : undefined}
                      />
                      {errors.phone ? <FieldError id="phone-error">{errors.phone}</FieldError> : null}
                    </Field>
                  </div>

                  <Field data-invalid={errors.email ? true : undefined}>
                    <FieldLabel htmlFor="email">{dict.checkout.emailLabel}</FieldLabel>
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
                      aria-invalid={errors.email ? true : undefined}
                      aria-describedby={errors.email ? "email-error" : undefined}
                    />
                    {errors.email ? <FieldError id="email-error">{errors.email}</FieldError> : null}
                  </Field>

                  <Field data-invalid={errors.address ? true : undefined}>
                    <FieldLabel htmlFor="address">{dict.checkout.addressLabel}</FieldLabel>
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
                      aria-invalid={errors.address ? true : undefined}
                      aria-describedby={errors.address ? "address-error" : undefined}
                    />
                    {errors.address ? (
                      <FieldError id="address-error">{errors.address}</FieldError>
                    ) : null}
                  </Field>

                  <Field
                    id="mapPoint"
                    tabIndex={-1}
                    data-invalid={errors.mapPoint ? true : undefined}
                    className="outline-none"
                  >
                    <div className="flex flex-col gap-1">
                      <FieldTitle>{dict.checkout.mapPoint}</FieldTitle>
                      <FieldDescription>{dict.checkout.mapPointHint}</FieldDescription>
                    </div>
                    <MapPicker
                      point={mapPoint}
                      onChange={(point) => {
                        setMapPoint(point);
                        clearError("mapPoint");
                      }}
                    />
                    {errors.mapPoint ? (
                      <FieldError id="mapPoint-error">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPinIcon className="size-3.5" />
                          {errors.mapPoint}
                        </span>
                      </FieldError>
                    ) : null}
                  </Field>
                </FieldGroup>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Order summary */}
        <Card className="w-full shrink-0 lg:w-80">
          <CardHeader>
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              {dict.checkout.orderSummary}
            </h2>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <ul className="flex flex-col gap-3 text-sm">
              {summary.map((item) => (
                <li key={item.key} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-foreground">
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
                  <span className="whitespace-nowrap font-medium text-foreground">
                    {formatIDR(item.total)}
                  </span>
                </li>
              ))}
            </ul>
            <Separator />
            <div className="flex justify-between text-lg">
              <span className="font-display font-semibold text-foreground">{dict.cart.total}</span>
              <span className="font-display font-semibold text-primary">
                {formatIDR(subtotal)}
              </span>
            </div>
            <Button type="submit" size="lg" className="mt-2 w-full">
              {dict.checkout.continueToPayment}
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
            <Link
              href="/cart"
              className="block text-center text-sm font-semibold text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
            >
              {dict.checkout.backToCart}
            </Link>
          </CardContent>
        </Card>
      </form>
    </main>
  );
}
