"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { CartFab } from "@/components/cart-fab";
import { SiteHeader } from "@/components/site-header";
import { initDb } from "@/lib/db";

// Renders the storefront chrome (header + floating cart) everywhere except
// the admin area, which owns its own shell (and seeds its own data).
export function StorefrontChrome() {
  const pathname = usePathname();

  // Seed the client-side DB (categories, master user, products, settings) on
  // any storefront visit. Idempotent — no-ops when data is already present,
  // so it's safe to run on every page load.
  useEffect(() => {
    let disposed = false;
    initDb().catch((err) => {
      if (!disposed) console.error("[KolShop] Storefront database init failed:", err);
    });
    return () => {
      disposed = true;
    };
  }, []);

  if (pathname?.startsWith("/ordal")) return null;
  return (
    <>
      <SiteHeader />
      <CartFab />
    </>
  );
}
