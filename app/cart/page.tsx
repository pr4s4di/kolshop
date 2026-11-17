"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/components/cart-provider";
import { formatIDR } from "@/lib/format";
import { isUnoptimizedImage } from "@/lib/image";
import { useLocale, interpolate } from "@/lib/i18n";
import { ArrowRightIcon, CartIcon, CupIcon, MinusIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

export default function CartPage() {
  const { lines, subtotal, setQty, setNote, removeLine } = useCart();
  const { dict } = useLocale();

  if (lines.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CartIcon />
            </EmptyMedia>
            <EmptyTitle role="heading" aria-level={1}>
              {dict.cart.empty.title}
            </EmptyTitle>
            <EmptyDescription>{dict.cart.empty.body}</EmptyDescription>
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

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <SectionHeading kicker={dict.cart.kicker} title={dict.cart.title} />

      <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-start">
        <ul className="flex-1 divide-y divide-border">
          {lines.map((line) => (
            <li key={line.key} className="flex items-center gap-4 py-5">
              <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-linear-to-br from-muted to-border/50 text-muted-foreground">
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
                  <CupIcon className="size-8" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-base font-semibold text-foreground">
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
                  className="mt-2 h-9 px-3 text-xs"
                />
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setQty(line.key, line.qty - 1)}
                  aria-label={interpolate(dict.cart.decreaseQty, { name: line.name })}
                >
                  <MinusIcon />
                </Button>
                <span
                  className="w-8 text-center text-sm font-bold text-foreground"
                  aria-live="polite"
                >
                  {line.qty}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setQty(line.key, line.qty + 1)}
                  aria-label={interpolate(dict.cart.increaseQty, { name: line.name })}
                >
                  <PlusIcon />
                </Button>
              </div>

              <p className="w-24 text-right font-display text-base font-semibold text-foreground">
                {formatIDR(line.price * line.qty)}
              </p>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeLine(line.key)}
                aria-label={interpolate(dict.cart.removeLine, { name: line.name })}
                className="text-muted-foreground hover:text-destructive"
              >
                <TrashIcon />
              </Button>
            </li>
          ))}
        </ul>

        <Card className="w-full shrink-0 lg:w-80">
          <CardHeader>
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              {dict.cart.summary}
            </h2>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <dl className="flex flex-col gap-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{dict.cart.subtotal}</dt>
                <dd className="font-semibold text-foreground">
                  {formatIDR(subtotal)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{dict.cart.delivery}</dt>
                <dd className="font-medium text-foreground">{dict.cart.selectedAtCheckout}</dd>
              </div>
            </dl>
            <Separator />
            <div className="flex justify-between text-lg">
              <span className="font-display font-semibold text-foreground">{dict.cart.total}</span>
              <span className="font-display font-semibold text-primary">
                {formatIDR(subtotal)}
              </span>
            </div>
            <Button size="lg" className="mt-2 w-full" nativeButton={false} render={<Link href="/checkout" />}>
              {dict.cart.proceedToCheckout}
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
            <Link
              href="/"
              className="block text-center text-sm font-semibold text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
            >
              {dict.cart.keepShopping}
            </Link>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
