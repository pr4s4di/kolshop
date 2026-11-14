"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { initDb, logout, hasCapability, type CapabilityId } from "@/lib/db";
import { Button, cn } from "@/components/ui";
import { BeanIcon, CupIcon, ReceiptIcon, StoreIcon } from "@/components/icons";
import {
  CogIcon,
  ListIcon,
  LoadingScreen,
  LogOutIcon,
  UsersIcon,
  getSessionSnapshot,
  notifySessionChanged,
  subscribeToSession,
  useCurrentUser,
} from "./_shared";

type NavItem = { href: string; label: string; icon: ReactNode; cap?: CapabilityId };

const NAV: NavItem[] = [
  { href: "/ordal", label: "Dashboard", icon: <StoreIcon className="h-5 w-5" /> },
  { href: "/ordal/orders", label: "Active Orders", icon: <ListIcon className="h-5 w-5" />, cap: "orders.view" },
  { href: "/ordal/pos", label: "POS", icon: <CupIcon className="h-5 w-5" />, cap: "pos.create" },
  { href: "/ordal/products", label: "Products", icon: <BeanIcon className="h-5 w-5" />, cap: "products.manage" },
  { href: "/ordal/users", label: "Users", icon: <UsersIcon className="h-5 w-5" />, cap: "users.manage" },
  { href: "/ordal/transactions", label: "Transactions", icon: <ReceiptIcon className="h-5 w-5" />, cap: "orders.view" },
  { href: "/ordal/logs", label: "Logs", icon: <ListIcon className="h-5 w-5" />, cap: "logs.view" },
  { href: "/ordal/settings", label: "Settings", icon: <CogIcon className="h-5 w-5" />, cap: "settings.manage" },
];

export default function OrdalLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useSyncExternalStore(subscribeToSession, getSessionSnapshot, () => null);
  const user = useCurrentUser();
  const [ready, setReady] = useState(false);

  useEffect(() => {
      let disposed = false;
      initDb()
        .then(() => {
          if (disposed) return;
          notifySessionChanged();
          setReady(true);
        })
        .catch((err) => {
          if (disposed) return;
          console.error("[KolShop] Database initialization failed:", err);
          // Still mark ready so UI loads, but log the error for debugging
          setReady(true);
        });
      return () => {
        disposed = true;
      };
    }, []);

  useEffect(() => {
    if (!ready) return;
    const isLogin = pathname === "/ordal/login";
    if (!session && !isLogin) router.replace("/ordal/login");
    else if (session && isLogin) router.replace("/ordal");
  }, [ready, session, pathname, router]);

  if (!ready) return <LoadingScreen />;
  if (pathname === "/ordal/login") return <>{children}</>;

  const visibleNav = NAV.filter((item) => !item.cap || (user !== null && hasCapability(user, item.cap)));
  const isActive = (href: string) => (href === "/ordal" ? pathname === "/ordal" : pathname.startsWith(href));

  const handleLogout = () => {
    logout();
    notifySessionChanged();
    router.replace("/ordal/login");
  };

  return (
    <div className="flex min-h-full w-full flex-col lg:flex-row">
      <aside className="sticky top-0 z-30 border-b border-border bg-card lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0 lg:flex-col">
        <div className="flex items-center justify-between px-4 pt-4 pb-3 lg:px-6 lg:pt-6">
          <Link href="/ordal" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-espresso-900 text-cream-50 shadow-sm">
              <CupIcon className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight text-espresso-900">KolShop</span>
          </Link>
          <span className="rounded-full bg-caramel-500/15 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-caramel-700 lg:hidden">
            Ordal
          </span>
        </div>
        <nav aria-label="Admin navigation" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:gap-1.5 lg:px-3 lg:pb-6">
          {visibleNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors lg:rounded-2xl",
                isActive(item.href)
                  ? "bg-espresso-900 text-cream-50 shadow-sm"
                  : "text-espresso-700 hover:bg-cream-100",
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-espresso-500 text-sm font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-bold text-espresso-900">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Signed out</p>
            )}
            <span
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide",
                user?.role === "master"
                  ? "border-espresso-900/30 bg-espresso-900 text-cream-50"
                  : "border-caramel-500/40 bg-caramel-500/10 text-caramel-700",
              )}
            >
              {user ? (user.role === "master" ? "Master" : "Staff") : "—"}
            </span>
          </div>
          <Button variant="secondary" size="sm" onClick={handleLogout}>
            <LogOutIcon className="h-4 w-4" />
            Log out
          </Button>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
