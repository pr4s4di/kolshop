"use client";

import Link from "next/link";
import { CupIcon } from "@/components/icons";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-espresso-200/70 bg-cream-50/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-espresso-900 text-cream-50 shadow-sm">
            <CupIcon className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-espresso-900">
            KolShop
          </span>
        </Link>

        <Link href="/order-status" className="btn btn-secondary btn-sm">
          Track your order
        </Link>
      </div>
    </header>
  );
}
