"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart-provider";
import { formatIDR } from "@/lib/format";
import { useLocale, interpolate } from "@/lib/i18n";
import {
  clearDraft,
  draftStore,
  generateOrderNumber,
  saveConfirmedOrder,
  type ConfirmedOrder,
} from "@/lib/order";
import { createCustomerOrder } from "@/lib/db/transactions";
import { BankIcon, CardIcon, WalletIcon } from "@/components/icons";
import { SectionHeading } from "@/components/section-heading";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const METHODS = [
  { id: "card" as const, icon: <CardIcon className="size-5.5" /> },
  { id: "ewallet" as const, icon: <WalletIcon className="size-5.5" /> },
  { id: "bank" as const, icon: <BankIcon className="size-5.5" /> },
];

export default function PaymentPage() {
  const router = useRouter();
  const { clear } = useCart();
  const { dict } = useLocale();
  const draft = useSyncExternalStore(draftStore.subscribe, draftStore.getSnapshot, () => null);
  const [method, setMethod] = useState(METHODS[0].id);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!draft && !processing) router.replace("/checkout");
  }, [draft, processing, router]);

  if (!draft) {
    // No draft means the checkout above is incomplete (or already paid): the
    // effect redirects to /checkout. Render nothing rather than flashing the
    // "nothing to pay" card for a frame on the way out.
    return null;
  }

  const handlePay = () => {
    if (processing) return;
    setProcessing(true);

    // Simulated payment gateway — replace with a real provider to go live.
    window.setTimeout(() => {
      const orderNumber = generateOrderNumber();
      const confirmed: ConfirmedOrder = {
        ...draft,
        orderNumber,
        paidAt: new Date().toISOString(),
      };
      saveConfirmedOrder(confirmed);

      // Create transaction in database for order tracking
      const paymentMethodMap: Record<string, "cash" | "card" | "qris"> = {
        card: "card",
        ewallet: "qris",
        bank: "cash",
      };
      const transactionLines = draft.items.map((item) => ({
        productId: item.productId,
        name: item.name,
        variantId: item.variantId,
        variantLabel: item.variantLabel,
        variantPrice: 0,
        qty: item.qty,
        unitPrice: item.price,
        addOns: [],
        note: item.note,
      }));
      const fulfillment = draft.delivery.method === "pickup" ? "pickup" : "delivery";
      createCustomerOrder({
        items: transactionLines,
        paymentMethod: paymentMethodMap[method] ?? "card",
        customerOrderNumber: orderNumber,
        fulfillment,
      });

      clearDraft();
      clear();
      router.push(`/success?order=${orderNumber}`);
    }, 1600);
  };

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <SectionHeading kicker={dict.payment.kicker} title={dict.payment.title} />

      <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-start">
        <Card className="flex-1">
          <CardHeader>
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              {dict.payment.paymentMethod}
            </h2>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              {METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  aria-pressed={method === m.id}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200",
                    method === m.id
                      ? "border-primary bg-muted ring-4 ring-primary/15"
                      : "border-border bg-card hover:border-primary/40 hover:bg-muted/50",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-11 shrink-0 place-items-center rounded-full transition-colors",
                      method === m.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {m.icon}
                  </span>
                  <span className="font-semibold text-foreground">{dict.payment.method[m.id]}</span>
                </button>
              ))}
            </div>
            <Alert className="px-4 py-3">
              <AlertDescription className="text-xs leading-5">{dict.payment.demoNote}</AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        <Card className="w-full shrink-0 lg:w-80">
          <CardHeader>
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              {dict.checkout.orderSummary}
            </h2>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <ul className="flex flex-col gap-3 text-sm">
              {draft.items.map((item) => (
                <li key={item.key} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-foreground">
                      {item.name}
                    </span>
                    {item.variantLabel && (
                      <span className="text-xs text-muted-foreground">
                        {item.variantLabel} · ×{item.qty}
                      </span>
                    )}
                    {item.note && (
                      <span className="block text-xs italic text-muted-foreground">
                        “{item.note}”
                      </span>
                    )}
                  </span>
                  <span className="whitespace-nowrap font-medium text-foreground">
                    {formatIDR(item.qty * item.price)}
                  </span>
                </li>
              ))}
            </ul>
            <Separator />
            <div className="flex justify-between text-lg">
              <span className="font-display font-semibold text-foreground">{dict.cart.total}</span>
              <span className="font-display font-semibold text-primary">
                {formatIDR(draft.subtotal)}
              </span>
            </div>
            <Button
              type="button"
              onClick={handlePay}
              disabled={processing}
              size="lg"
              className="mt-2 w-full"
            >
              {processing
                ? dict.payment.processing
                : interpolate(dict.payment.pay, { amount: formatIDR(draft.subtotal) })}
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
