"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/components/cart-provider";
import { formatIDR } from "@/lib/format";
import { isUnoptimizedImage } from "@/lib/image";
import { useLocale, interpolate } from "@/lib/i18n";
import { ArrowRightIcon, CartIcon, CupIcon, MinusIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { Button, Card, EmptyState, Input } from "@/components/ui";

export default function CartPage() {
  const { lines, subtotal, setQty, setNote, removeLine } = useCart();
  const { dict } = useLocale();

  if (lines.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center">
        <EmptyState
          headingLevel={1}
          icon={<CartIcon className="h-9 w-9" />}
          title={dict.cart.empty.title}
          body={dict.cart.empty.body}
          action={
            <Link href="/" className="btn btn-primary btn-lg">
              {dict.cart.browseMenu}
            </Link>
          }
        />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <p className="section-kicker">{dict.cart.kicker}</p>
      <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-espresso-900">
        {dict.cart.title}
      </h1>

      <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-start">
        <ul className="flex-1 divide-y divide-espresso-100">
          {lines.map((line) => (
            <li key={line.key} className="flex items-center gap-4 py-5">
              <div className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-cream-100 to-espresso-200/50 text-espresso-500">
                {line.image ? (
                  <Image
                    src={line.image}
                    alt={line.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                    unoptimized={isUnoptimizedImage(line.image)}
                  />
                ) : (
                  <CupIcon className="h-8 w-8" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-base font-semibold text-espresso-900">
                  {line.name}
                </p>
                <p className="mt-0.5 text-xs font-medium text-muted-foreground">
                  {line.variantLabel ?? dict.cart.standard}
                </p>
                <Input
                  type="text"
                  value={line.note ?? ""}
                  onChange={(e) => setNote(line.key, e.target.value)}
                  maxLength={80}
                  placeholder={dict.cart.notePlaceholder}
                  aria-label={interpolate(dict.cart.noteAria, { name: line.name })}
                  className="mt-2 h-9 rounded-xl px-3 text-xs"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQty(line.key, line.qty - 1)}
                  aria-label={interpolate(dict.cart.decreaseQty, { name: line.name })}
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-espresso-200 bg-white text-espresso-700 transition-all duration-200 hover:border-espresso-400 hover:bg-cream-50 active:scale-95"
                >
                  <MinusIcon className="h-4 w-4" />
                </button>
                <span
                  className="w-8 text-center text-sm font-bold text-espresso-900"
                  aria-live="polite"
                >
                  {line.qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty(line.key, line.qty + 1)}
                  aria-label={interpolate(dict.cart.increaseQty, { name: line.name })}
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-espresso-200 bg-white text-espresso-700 transition-all duration-200 hover:border-espresso-400 hover:bg-cream-50 active:scale-95"
                >
                  <PlusIcon className="h-4 w-4" />
                </button>
              </div>

              <p className="w-24 text-right font-display text-base font-semibold text-espresso-900">
                {formatIDR(line.price * line.qty)}
              </p>

              <button
                type="button"
                onClick={() => removeLine(line.key)}
                aria-label={interpolate(dict.cart.removeLine, { name: line.name })}
                className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-espresso-300 transition-all duration-200 hover:bg-red-50 hover:text-destructive active:scale-95"
              >
                <TrashIcon className="h-4.5 w-4.5" />
              </button>
            </li>
          ))}
        </ul>

        <Card className="w-full shrink-0 p-6 lg:w-80">
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-caramel-600">
            {dict.cart.summary}
          </h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{dict.cart.subtotal}</dt>
              <dd className="font-semibold text-espresso-900">
                {formatIDR(subtotal)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{dict.cart.delivery}</dt>
              <dd className="font-medium text-espresso-800">{dict.cart.selectedAtCheckout}</dd>
            </div>
            <div className="flex justify-between border-t border-espresso-100 pt-3 text-lg">
              <dt className="font-display font-semibold text-espresso-900">{dict.cart.total}</dt>
              <dd className="font-display font-semibold text-caramel-600">
                {formatIDR(subtotal)}
              </dd>
            </div>
          </dl>
          <Link href="/checkout" className="mt-6 block">
            <Button size="lg" className="w-full">
              {dict.cart.proceedToCheckout}
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
          </Link>
          <Link
            href="/"
            className="mt-3 block text-center text-sm font-semibold text-espresso-600 underline-offset-4 transition hover:text-espresso-900 hover:underline"
          >
            {dict.cart.keepShopping}
          </Link>
        </Card>
      </div>
    </main>
  );
}
