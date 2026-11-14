"use client";

import Link from "next/link";
import { useCart } from "@/components/cart-provider";
import { useLocale } from "@/lib/i18n";
import { CartIcon } from "@/components/icons";

export function CartFab() {
  const { count } = useCart();
  const { dict } = useLocale();

  return (
    <aside aria-label={dict.cart.title}>
      <Link
        href="/cart"
        aria-label={dict.cartFab.aria}
        className="fixed right-5 bottom-5 z-30 grid h-14 w-14 place-items-center rounded-full bg-espresso-900 text-cream-50 shadow-[var(--shadow-cozy-lg)] transition-all duration-200 hover:bg-espresso-800 active:scale-[0.95]"
      >
        <CartIcon className="h-6 w-6" />
        {count > 0 && (
          <span className="badge absolute -top-1 -right-1">{count}</span>
        )}
      </Link>
    </aside>
  );
}
