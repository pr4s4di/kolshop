import type { Metadata } from "next";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { Fraunces, Nunito_Sans } from "next/font/google";
import { CartProvider } from "@/components/cart-provider";
import { StorefrontChrome } from "@/components/storefront-chrome";
import { ErrorBoundary } from "@/components/error-boundary";
import { ThemeProvider } from "@/components/theme-provider";
import { LocaleProvider } from "@/lib/i18n";
import { getDictionary, resolveLocale } from "@/lib/i18n/dictionaries";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = resolveLocale((await cookies()).get("kolshop.locale")?.value);
  const dict = getDictionary(locale);
  return {
    title: dict.meta.title,
    description: dict.meta.description,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Force dynamic rendering so the per-request CSP nonce (set in proxy.ts)
  // is applied to this page's inline scripts. See Next 16 CSP guide.
  await connection();
  // Read the theme cookie server-side and apply the `dark` class to the
  // <html> element so the correct theme pre-renders (no flash-of-wrong-theme).
  const theme = (await cookies()).get("kolshop.theme")?.value === "dark" ? "dark" : "light";
  const themeClass = theme === "dark" ? " dark" : "";
  // Read the locale cookie server-side (default: id) so <html lang> and the
  // client LocaleProvider match the pre-rendered content.
  const locale = resolveLocale((await cookies()).get("kolshop.locale")?.value);
  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${nunitoSans.variable} h-full antialiased${themeClass}`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider theme={theme}>
          <LocaleProvider locale={locale}>
            <ErrorBoundary>
              <CartProvider>
                <StorefrontChrome />
                {children}
              </CartProvider>
            </ErrorBoundary>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
