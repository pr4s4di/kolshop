"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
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
import { ArrowLeftIcon, BankIcon, CardIcon, WalletIcon } from "@/components/icons";
import { Button, Card, cn } from "@/components/ui";

const METHODS = [
  { id: "card" as const, icon: <CardIcon className="h-5.5 w-5.5" /> },
  { id: "ewallet" as const, icon: <WalletIcon className="h-5.5 w-5.5" /> },
  { id: "bank" as const, icon: <BankIcon className="h-5.5 w-5.5" /> },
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
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center">
        <div className="flex flex-col items-center px-4 py-20 text-center">
          <div className="grid h-20 w-20 place-items-center rounded-full bg-cream-100">
            <CardIcon className="h-9 w-9 text-espresso-500" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold text-espresso-900">
            {dict.payment.nothingTitle}
          </h1>
          <Link href="/checkout" className="mt-7">
            <Button size="lg" variant="secondary">
              <ArrowLeftIcon className="h-4 w-4" /> {dict.payment.backToCheckout}
            </Button>
          </Link>
        </div>
      </main>
    );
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
      <p className="section-kicker">{dict.payment.kicker}</p>
      <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-espresso-900">
        {dict.payment.title}
      </h1>

      <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-start">
        <section className="card flex-1 p-6">
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-caramel-600">
            {dict.payment.paymentMethod}
          </h2>
          <div className="mt-4 space-y-3">
            {METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMethod(m.id)}
                aria-pressed={method === m.id}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200",
                  method === m.id
                    ? "border-espresso-500 bg-cream-100 shadow-[0_0_0_4px_rgb(124_74_33/0.12)]"
                    : "border-espresso-200 bg-white hover:border-espresso-400 hover:bg-cream-50",
                )}
              >
                <span
                  className={cn(
                    "grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors",
                    method === m.id ? "bg-espresso-500 text-white" : "bg-cream-100 text-espresso-600",
                  )}
                >
                  {m.icon}
                </span>
                <span className="font-semibold text-espresso-900">{dict.payment.method[m.id]}</span>
              </button>
            ))}
          </div>
          <p className="mt-5 rounded-2xl bg-cream-100 px-4 py-3 text-xs leading-5 text-muted-foreground">
            {dict.payment.demoNote}
          </p>
        </section>

        <Card className="w-full shrink-0 p-6 lg:w-80">
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-caramel-600">
            {dict.checkout.orderSummary}
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            {draft.items.map((item) => (
              <li key={item.key} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-espresso-900">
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
                <span className="whitespace-nowrap font-medium text-espresso-800">
                  {formatIDR(item.qty * item.price)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-espresso-100 pt-4 text-lg">
            <span className="font-display font-semibold text-espresso-900">{dict.cart.total}</span>
            <span className="font-display font-semibold text-caramel-600">
              {formatIDR(draft.subtotal)}
            </span>
          </div>
          <Button
            type="button"
            onClick={handlePay}
            disabled={processing}
            size="lg"
            className="mt-6 w-full"
          >
            {processing
              ? dict.payment.processing
              : interpolate(dict.payment.pay, { amount: formatIDR(draft.subtotal) })}
          </Button>
        </Card>
      </div>
    </main>
  );
}
