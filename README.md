This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Demo & Security

KolShop is a **demo** e-commerce app. Payment is simulated entirely in the
browser: no real money is charged and no order is persisted or sent
server-side (there is no backend). All cart/order data is held in `localStorage`
on the user's own device.

Security hardening included in this repo:

- `proxy.ts` applies a per-request **Content-Security-Policy (CSP)** with a
  nonce (script-src uses `'nonce-…' 'strict-dynamic'`), plus
  `frame-ancestors 'none'` to prevent clickjacking. All routes are dynamically
  rendered so the nonce is valid on every page.
- `next.config.ts` sets `X-Frame-Options`, `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`,
  and disables the `x-powered-by` header.
- Order numbers are generated with `crypto.getRandomValues` (not `Math.random`).
- `localStorage` payloads are shape-validated on load, and the confirmed order
  (which contains customer PII) is cleared after 7 days.
- An `ErrorBoundary` renders a friendly fallback instead of a white screen if a
  page crashes.

> ⚠️ This is not production-ready: do not reuse the client-side payment flow,
> or real-world order validation, for a live store.

## Testing

End-to-end tests run with [Playwright](https://playwright.dev) against the
dev server (port 3000; if one is already running, tests reuse it — Next 16
only allows a single dev server per repo):

```bash
npm run test:e2e              # run the suite (Chromium, WebKit)
npm run test:e2e:install      # (re)install the Playwright browsers
```

To run a single test or browser: `npx playwright test e2e/smoke.spec.ts
--project=chromium`. Firefox is configured but off by default — Playwright's
Firefox Nightly currently fails to launch on macOS 26+.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
