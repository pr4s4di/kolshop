"use client";
import Image from "next/image";
import Link from "next/link";
import { MoonIcon, SunIcon } from "@/components/icons";
import { useTheme } from "@/components/theme-provider";
import { useLocale } from "@/lib/i18n";

export function SiteHeader() {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, dict } = useLocale();
  const isDark = theme === "dark";
  const switchTo = (next: "id" | "en") => {
    if (next !== locale) setLocale(next);
  };
  return (
    <header className="sticky top-0 z-20 border-b border-espresso-200/70 bg-cream-50/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-espresso-900 text-cream-50 shadow-sm">
            <Image
              src="/logo-coffee-shop.png"
              alt={dict.common.logoAlt}
              width={36}
              height={36}
            />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-espresso-900">
            KolShop
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {/* Language switcher */}
          <div
            role="group"
            aria-label={locale === "id" ? dict.common.langToEn : dict.common.langToId}
            className="flex items-center overflow-hidden rounded-full border border-espresso-200"
          >
            <button
              type="button"
              onClick={() => switchTo("id")}
              aria-pressed={locale === "id"}
              aria-label={dict.common.langToId}
              className="px-2.5 py-2 text-xs font-bold leading-none transition-colors aria-pressed:bg-espresso-900 aria-pressed:text-cream-50 aria-pressed:hover:bg-espresso-800 hover:bg-cream-50 text-espresso-700"
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => switchTo("en")}
              aria-pressed={locale === "en"}
              aria-label={dict.common.langToEn}
              className="border-l border-espresso-200 px-2.5 py-2 text-xs font-bold leading-none transition-colors aria-pressed:bg-espresso-900 aria-pressed:text-cream-50 aria-pressed:hover:bg-espresso-800 hover:bg-cream-50 text-espresso-700"
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? dict.common.themeToggle.light : dict.common.themeToggle.dark}
            className="grid h-9 w-9 place-items-center rounded-full border border-espresso-200 text-espresso-700 transition-colors hover:border-espresso-400 hover:bg-cream-50 active:scale-[0.97]"
          >
            {isDark ? (
              <SunIcon className="h-5 w-5" />
            ) : (
              <MoonIcon className="h-5 w-5" />
            )}
          </button>

          <Link href="/order-status" className="btn btn-secondary btn-sm">
            {dict.common.nav.trackOrder}
          </Link>
        </div>
      </div>
    </header>
  );
}
