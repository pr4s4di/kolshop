import type { Metadata } from "next";
import { connection } from "next/server";
import { Fraunces, Nunito_Sans } from "next/font/google";
import { CartProvider } from "@/components/cart-provider";
import { CartFab } from "@/components/cart-fab";
import { SiteHeader } from "@/components/site-header";
import { ErrorBoundary } from "@/components/error-boundary";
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

export const metadata: Metadata = {
  title: "KolShop — Online Coffee Shop",
  description: "Order coffee, espresso, and more for pickup or delivery.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Force dynamic rendering so the per-request CSP nonce (set in proxy.ts)
  // is applied to this page's inline scripts. See Next 16 CSP guide.
  await connection();
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${nunitoSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ErrorBoundary>
          <CartProvider>
            <SiteHeader />
            {children}
            <CartFab />
          </CartProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
