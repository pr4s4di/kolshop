# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

> **Direction:** this file is the design direction for KolShop. Implementations must
> follow it, and it must be kept in sync with `app/globals.css` (the source of the tokens).

---

**Project:** KolShop
**Synced:** 2026-11-05
**Category:** E-commerce (storefront + admin/ordal)

---

## Global Rules

### Color Palette

Light mode (default). Dark mode is the flipped scale below.

| Role | Hex | CSS Variable |
|------|-----|--------------|
| Primary | `#7C4A21` | `--color-primary` (espresso-500) |
| On Primary | `#FFFFFF` | `--color-primary-foreground` |
| Secondary | `#F6EEE2` | `--color-secondary` (cream-100) |
| On Secondary | `#4A2E15` | `--color-secondary-foreground` (espresso-800) |
| Accent/CTA | `#A0612B` | `--color-accent` (caramel-500) |
| On Accent/CTA | `#FFFFFF` | `--color-accent-foreground` |
| Background | `#FBF6EF` | `--color-background` (cream-50) |
| Foreground | `#2A1A12` | `--color-foreground` (espresso-900) |
| Card | `#FFFFFF` | `--color-card` |
| Card Foreground | `#2A1A12` | `--color-card-foreground` |
| Muted | `#EDE0CF` | `--color-muted` (cream-200) |
| Muted Foreground | `#7A5C44` | `--color-muted-foreground` |
| Border | `#E9DCCB` | `--color-border` |
| Destructive | `#B3261E` | `--color-destructive` |
| On Destructive | `#FFFFFF` | `--color-destructive-foreground` |
| Ring | `#7C4A21` | `--color-ring` (espesso-500) |
| Success | `#2F6B47` | `--color-success` |

**Color Notes:** Warm espresso browns carry identity; cream neutrals are the canvas;
caramel is the single accent used sparingly. Max active palette: 2 core colors
(espresso, cream) + 1 accent (caramel). Neutral white/grey do not count toward the cap.

Dark mode (`html.dark`): the cream scale flips to dark browns, espresso to light tans,
caramel to brighter golds. Key overrides: card `#221710`, muted foreground `#BCA996`,
border `#382A1C`, primary `#B99577`, accent `#D9A15F`.

### Typography

- **Display (headings):** Fraunces, loaded via `next/font/google` (`--font-fraunces`), weights 400–700. Editorial serif for headings, logo, stat values, section titles.
- **Body:** Nunito Sans, loaded via `next/font/google` (`--font-nunito-sans`), weights 400–800. Friendly rounded sans for UI text, labels, buttons.
- **Mood:** warm, handcrafted coffeehouse; editorial headlines over friendly body copy.
- No `@import` font URLs; fonts come from `next/font/google` in `app/layout.tsx`.

### Spacing

Tailwind spacing scale is used directly. Common register: `p-4`/`gap-2.5` for tight
controls, `p-6` for cards, `p-8` for page sections and admin content, `space-y-8`
between page sections. Mobile uses the tighter end of the scale.

### Shadow Depths

| Token | Value | Usage |
|-------|-------|-------|
| `--shadow-cozy` | `0 1px 2px rgb(60 30 10 / 0.05), 0 10px 30px -8px rgb(60 30 10 / 0.14)` | Cards, panels (subtle lift) |
| `--shadow-cozy-lg` | `0 2px 4px rgb(60 30 10 / 0.06), 0 24px 48px -12px rgb(60 30 10 / 0.2)` | Hover elevation, modals, dropdowns |

Shadows are elevation markers, not a default on everything. Most surfaces sit flat.

---

## Component Specs

UI is built from **shadcn/ui** primitives (`components/ui/`, base-nova preset, Base UI).
Never restyle a primitive at the call site — customize the component file once, or use a
built-in variant. Semantic tokens only (`bg-card`, `text-muted-foreground`, `border-border`),
never raw palette classes or `dark:` overrides.

### Buttons

`@/components/ui/button` — base: inline-flex, `rounded-full`, `font-semibold`,
`gap-2`, `transition-all`, `disabled:opacity-50`.

- `default`: `bg-primary text-primary-foreground` (espresso).
- `outline`: `border-border bg-background`, hover `bg-muted`.
- `soft`: `bg-foreground text-background` — the deep-espresso "soft" action.
- `ghost`: no fill, hover `bg-muted` — icon-only and quiet actions.
- `destructive`: tinted destructive fill.
- Sizes: default `h-11 px-5`, `lg` `h-12 px-7`, `sm` `h-9 px-4 text-xs`,
  `icon` `size-11`. Min tap target 44×44 on touch.
- Icons inside a button get `data-icon="inline-start|inline-end"`; no size classes.

### Cards

`@/components/ui/card` composes `Card` → `CardHeader` (+`CardTitle`,
`CardDescription`, `CardAction`) → `CardContent` → `CardFooter`. Panel:
`rounded-2xl bg-card ring-1 ring-border shadow-cozy`, spacing via `--card-spacing`.
Never add `p-6`-style padding at the call site.

### Inputs

`@/components/ui/input` / `textarea` / `native-select`: `h-11 rounded-xl
border-input bg-transparent px-4`, focus `border-ring` + `ring-4 ring-ring/15`.
Field labels, hints and errors come from `@/components/ui/field`:
`FieldGroup` wraps the form, `Field` carries `data-invalid`, the control carries
`aria-invalid`, `FieldError`/`FieldDescription` render the message. Every control
has an associated `FieldLabel`/`Label` and an `id`.

### Chips & Badges

- Filter chips are `ToggleGroup` + `ToggleGroupItem` (single-select, `value` is an array).
- Counts and statuses are `Badge` (`secondary`, `outline`, `destructive`), not custom spans.

### Modals

`Dialog` from `@/components/ui/dialog` (Base UI): overlay + centred panel, focus trap,
Escape and outside-press dismissal, focus restored to the trigger. `DialogTitle` is
mandatory. The admin `Modal` in `app/ordal/_shared.tsx` keeps its `{title, onClose,
children}` API on top of `Dialog`.


---

## Style Guidelines

**Style:** Warm Coffeehouse Craft

**Keywords:** warm browns, cream neutrals, caramel accent, editorial Fraunces serif
display, friendly rounded surfaces, generous radius, cozy warm shadows, calm motion.

**Best For:** neighborhood coffee shop ordering, pickup/delivery, small merchant admin.

**Key Effects:** light theme default with a complete working dark mode; hover-only motion
(state transitions, `active:scale`); one deliberate accent (caramel) at key moments.

### Page Patterns

- **Storefront:** sticky rounded header, warm gradient hero band, product grid, cart
  drawer/FAB, checkout flow. Centered content column (max-w-5xl) for reading comfort.
- **Admin (ordal):** edge-to-edge shell: fixed sidebar navigation (desktop), top bar,
  content area. Dashboard shows only real data metrics. Tables scroll horizontally
  inside cards at narrow widths rather than overflowing the page.

---

## Anti-Patterns (Do NOT Use)

- ❌ Flat design without depth
- ❌ Text-heavy pages

### Additional Forbidden Patterns

- ❌ **Emojis as icons** — Use SVG icons (custom inline set in `components/icons.tsx`)
- ❌ **Missing cursor:pointer** — All clickable elements must have cursor:pointer
- ❌ **Layout-shifting hovers** — Avoid scale transforms that shift layout (only `active:scale` press feedback)
- ❌ **Low contrast text** — Maintain 4.5:1 minimum contrast ratio (placeholders included)
- ❌ **Instant state changes** — Always use transitions (150-300ms)
- ❌ **Invisible focus states** — Focus states must be visible for a11y
- ❌ **Em dashes (—) in UI copy** — use comma, period, colon, or parentheses
- ❌ **Invented dashboard numbers** — metrics must come from real data or be labeled placeholder

---

## Pre-Delivery Checklist

Before delivering any UI code, verify:

- [ ] No emojis used as icons (use SVG instead)
- [ ] All icons from the project's inline SVG set
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with smooth transitions (150-300ms)
- [ ] Light + dark mode: text contrast 4.5:1 minimum (placeholders included)
- [ ] Focus states visible for keyboard navigation
- [ ] Modals close on Escape and trap focus
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile
