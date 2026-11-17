"use client";

import Link from "next/link";
import { useCart } from "@/components/cart-provider";
import { useLocale } from "@/lib/i18n";
import { CartIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";

export function CartFab() {
  const { count } = useCart();
  const { dict } = useLocale();

  return (
    <aside aria-label={dict.cart.title}>
      <Link
        href="/cart"
        aria-label={dict.cartFab.aria}
        className="fixed right-5 bottom-5 z-30 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-cozy-lg transition-all duration-200 hover:bg-primary/90 active:scale-95"
      >
        <CartIcon className="size-6" />
        {count > 0 && (
          <Badge variant="secondary" className="absolute -top-1 -right-1 min-w-5 justify-center tabular-nums">
            {count}
          </Badge>
        )}
      </Link>
    </aside>
  );
}
