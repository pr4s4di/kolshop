# Client-side database layer (lib/db)

This directory implements the entire **client-side data layer** for the coffee shop
admin system, backed by `localStorage`. Everything runs in the browser; there is no
backend and no server code. It reuses the generic `createLocalStore` helper from
`lib/local-store.ts` (which powers `useSyncExternalStore`-driven stores) and follows
the validation style of `lib/order.ts`.

## How a store works

Each domain module owns one store created with `createLocalStore<T>(key, parse, serverValue)`:

- `key` — the `localStorage` namespace for that entity.
- `parse` — a type-guard validator that sanitizes whatever is read back from storage;
  malformed records are dropped and the store falls back to a safe default.
- `serverValue` — the initial value used on the server / before storage is read
  (`[]` for collections, `null` for the session).

All mutation operations write through `store.write(...)`, which also notifies React
subscribers via `useSyncExternalStore`.

### Storage keys

| Store | Key |
| --- | --- |
| Users | `kolshop.db.users` |
| Categories | `kolshop.db.categories` |
| Products | `kolshop.db.products` |
| Transactions | `kolshop.db.transactions` |
| Settings | `kolshop.db.settings` |
| Activity logs | `kolshop.db.logs` |
| Session | `kolshop.session` |

## Entities (and why they are persisted)

### User

A staff or master account. Stored **hashed** (SHA-256 via `crypto.subtle`) — never
plaintext. Capabilities are assigned per user; the **master** role always stores
`capabilities: []` because master is *implicitly all-capable* (see
`hasCapability`). A master is also protected: the system refuses to demote,
deactivate, or delete the last remaining master. Staff accounts carry an explicit
capability list (`products.manage`, `users.manage`, `orders.view`,
`orders.updateStatus`, `pos.create`, `logs.view`, `settings.manage`). Users track
`createdAt`, `updatedAt`, and `lastLoginAt` for audit and UX purposes.

### Category

A menu grouping. Products reference a category by `categoryId`. Categories have a
`sortOrder` (used to order dropdowns) and an `active` flag so they can be soft-hidden
without breaking product references. Deleting a category that is still referenced by
at least one product is refused ("category is in use by products"). Two categories are
seeded (`coffee`, `non-coffee`).

### Product

The sellable menu. Products carry `categoryId` (FK to Category), a base `price`, and
a list of **flexible variants** where each variant has its own `price` (0 = free/no
surcharge). Variants are arbitrary (e.g. Ice/Hot, size, milk type) rather than a fixed
Ice/Hot toggle, and add-ons remain a separate per-product list. Products are seeded from
the static catalog in `lib/products.ts` (legacy `category` is mapped to `categoryId`),
enriched with per-product add-ons and an `active` flag so items can be soft-disabled
without deleting history. Products are stored locally so an owner/admin can manage the
menu without touching code.

### Transaction

A completed (or in-progress) order, a `POS`/`orders` record. It is immutable in
the sense that it is never edited — only its **status** advances. Line items are
denormalized (copies of product name/price/variant/add-ons at time of sale) so
historical orders stay accurate even if the menu changes later. Every status change
is appended to `statusHistory` (an audit trail of *who* moved it and *when*), and
transitions are constrained by `STATUS_TRANSITIONS`.

Transactions also record **fulfillment** (`delivery` / `pickup`) and **tax** details:
`taxRatePercent`, `priceIncludesTax`, and the computed `taxAmount`. When
`priceIncludesTax` is true the tax is extracted from the subtotal and the total stays
at the subtotal; otherwise tax is added on top.

Line items are denormalized copies of what was sold, and may carry an optional
`variantPrice` — the surcharge of the chosen variant (0 = free/no surcharge).
When present it is added to the base `unitPrice` when computing the line total:
`(unitPrice + variantPrice + Σ addOns) × qty`. Legacy lines without
`variantPrice` are still accepted and treat it as 0.

### Settings

Business-wide preferences: `businessName`, `taxRatePercent` (0–100),
`priceIncludesTax`, `deliveryEnabled` / `pickupEnabled` (at least one must remain
enabled), and a `receiptFooter`. Seeded with `DEFAULT_SETTINGS`. The POS reads these
to decide which fulfillment options to offer and how to compute tax.

### ActivityLog

The audit trail. Every data-mutating operation appends a log entry recording the
actor (id + name), the action, the affected entity, and a human-readable detail.
Logs are stored newest-first. This is what makes the admin system accountable and
recoverable. Failed logins also produce `user.login_failed` entries (actor name =
attempted email) so security issues are visible. Log actions cover users, products,
categories, transactions, and settings.

### Session

The currently logged-in user, `{ userId, loginAt }`. Kept tiny and separate from
users; it is written on login and cleared on logout. Guarding the UI is done by
reading the session and resolving the user's capabilities.

## Legacy migration

Existing `localStorage` data (pre-Category/flexible-variant/settings) survives
migration via tolerant parse guards:

- **Products** written with the legacy `category: "Coffee" | "Non-Coffee"` field are
  normalized to `categoryId` (`coffee` / `non-coffee`; unknown values are slugified).
  Variants without a `price` default to `0`. Missing timestamps/`active` fall back to
  safe defaults.
- **Transactions** missing `fulfillment` / tax fields normalize to `"pickup"`,
  `taxRatePercent: 0`, `priceIncludesTax: false`, `taxAmount: 0`.
- **Settings** fall back to `DEFAULT_SETTINGS` on malformed/missing fields.

## Notes

- `initDb()` is idempotent: it seeds categories first, then the master user, product
  catalog, and default settings, only when their stores are empty.
- Every persisted value is validated by a `parse` guard on read, so corrupted or
  edited `localStorage` never crashes the UI — it just falls back to safe defaults.
- Flexible variants carry an optional per-variant surcharge (`variantPrice`, 0 =
  free) that is included in line totals; `TransactionLine.variantPrice` documents
  this on an order line.
- Master user seed: `owner@kolshop.local` / `kolshop123` (hashed at seed time).
