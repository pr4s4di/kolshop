"use client";
import Image from "next/image";
import Link from "next/link";
import { MoonIcon, SunIcon } from "@/components/icons";
import { useTheme } from "@/components/theme-provider";
import { useLocale } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export function SiteHeader() {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, dict } = useLocale();
  const isDark = theme === "dark";
  const switchTo = (next: "id" | "en") => {
    if (next !== locale) setLocale(next);
  };
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
            <Image
              src="/logo-coffee-shop.png"
              alt={dict.common.logoAlt}
              width={36}
              height={36}
            />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-foreground">
            KolShop
          </span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Language switcher */}
          <ToggleGroup
            value={[locale]}
            onValueChange={(next) => {
              const nextLocale = next[0];
              if (nextLocale === "id" || nextLocale === "en") switchTo(nextLocale);
            }}
            spacing={0}
            variant="outline"
            size="sm"
            aria-label={locale === "id" ? dict.common.langToEn : dict.common.langToId}
          >
            <ToggleGroupItem
              value="id"
              aria-label={dict.common.langToId}
              className="w-9 font-bold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              ID
            </ToggleGroupItem>
            <ToggleGroupItem
              value="en"
              aria-label={dict.common.langToEn}
              className="w-9 font-bold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              EN
            </ToggleGroupItem>
          </ToggleGroup>

          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={toggleTheme}
            aria-label={isDark ? dict.common.themeToggle.light : dict.common.themeToggle.dark}
          >
            {isDark ? <SunIcon /> : <MoonIcon />}
          </Button>

          <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/order-status" />} className="px-3 sm:px-4">
            {dict.common.nav.trackOrder}
          </Button>
        </div>
      </div>
    </header>
  );
}
