"use client";

import { usePathname } from "next/navigation";
import { CartFab } from "@/components/cart-fab";
import { SiteHeader } from "@/components/site-header";

// Renders the storefront chrome (header + floating cart) everywhere except
// the admin area, which owns its own shell.
export function StorefrontChrome() {
  const pathname = usePathname();
  if (pathname?.startsWith("/ordal")) return null;
  return (
    <>
      <SiteHeader />
      <CartFab />
    </>
  );
}
