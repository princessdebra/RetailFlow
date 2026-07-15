# RetailFlow POS — Frontend

Frontend-first build of the RetailFlow POS platform. Every screen runs against a
typed mock data layer, so the UI is fully demoable before the Spring Boot backend
exists. Swapping to the real API later is a one-flag change.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000 → the public landing page
```

`npm run build` and `npm run typecheck` both pass under TypeScript strict mode.

### Demo sign-in

Use the one-tap role chips on the login screen, or any seeded email with password
`demo1234`:

| Email | Role | Business |
|---|---|---|
| amara@meridianrx.example | Owner | Both (shows the business switcher) |
| grace@meridianrx.example | Manager | Meridian Pharmacy |
| joy@meridianrx.example | Cashier | Meridian Pharmacy |
| peter@meridianrx.example | Inventory clerk | Meridian Pharmacy |
| sam@ironworks.example | Owner | Ironworks Hardware |

Sign in as the Cashier and try to open `/app/reports` directly — the role guard
blocks it. Forgot-password surfaces the reset link inline (no mail server needed)
so you can walk the full reset flow.

## Modules

- **Module 1 — Foundations** ✓ design system, app shell, dashboard, swappable mock data layer.
- **Module 2 — Auth** ✓ login, forgot/reset password, persisted session, route + role guards.
- **Module 3 — Onboarding** ✓ 3-step new-business wizard, team management (invite, role, status).
- **Module 4 — Products & categories** ✓ full CRUD catalog, nested categories, per-business
  custom attribute fields, soft-archive.
- **Module 5 — Inventory** ✓ append-only ledger, receive, typed-reason adjustments, stock
  history, low-stock filters; dashboard now reads the same ledger.
- **Module 6 — POS checkout** ✓ the hero screen: barcode-first product grid, live cart with
  steppers and per-line + order-level discounts (percent or fixed), tax breakdown, hold/resume,
  split-tender payment, and an on-screen receipt. A completed sale validates stock for every
  line, then deducts it from the same inventory ledger Module 5 owns — checkout never edits
  stock any other way.
- **Module 7 — Customers** ✓ customer profiles (name, phone unique per business, email),
  loyalty points auto-calculated from purchase totals (1 point per currency unit), purchase
  history per customer derived from real sales, and a **checkout customer picker** — search
  by name/phone, quick-add new, or leave as walk-in. A completed sale now updates the linked
  customer's loyalty points, total spent, and visit count immediately.
- **Module 8 — Suppliers & purchase orders** ✓ supplier profiles CRUD, PO lifecycle
  (draft → sent → received → closed) with enforced transition rules, multi-line PO form, and
  **receive flow that auto-updates inventory** — receiving a PO appends a `po_receipt`
  transaction per line through the same `inventoryApi.receive()` entry point as manual receipts,
  so the ledger stays unified and stock truth is never fragmented.

### Try the PO → inventory flow

Open **Suppliers & Purchasing**, switch to the "Purchase orders" tab. The pharmacy tenant has
a seeded PO in "Sent" status — open it and click "Receive goods." This writes a stock receipt
per line and moves the PO to "Received." Check the Inventory page to confirm the products'
on-hand counts increased, and open their stock history to see the `po_receipt` entries with
the PO reference. Then close the PO from the detail view.

To create a new PO: add a supplier first (Suppliers tab → Add supplier), then create a PO
selecting that supplier and adding product lines with quantities and unit costs. The PO starts
as "Draft" — mark it sent, then receive it when the delivery arrives.

- **Module 9 — Reporting dashboard** ✓ four tabbed reports — **Sales** (daily revenue bar
  chart, transaction count, AOV), **Inventory** (stock valuation at cost, low/out-of-stock
  counts), **Profit** (revenue vs. cost-of-goods area chart, gross margin — **owner-only**,
  matching the brief), and **Cashier performance** (sales per cashier, ranked). Every number
  is computed live from the real sales, inventory, and product stores built in Modules 5–8 —
  there's no separate report mock to drift out of sync. Each report exports to CSV.

### Try reports

Open **Reports**. If you've completed sales at Checkout, Sales and Profit populate with real
bar/area charts (Recharts, as planned from Module 1). Inventory always has data once any
product has stock. Sign in as a **Manager** (not Owner) and the Profit tab shows a lock icon
and can't be opened — matching "owner-only" from the brief, enforced the same way role-gated
nav items are. Every table has an **Export CSV** button that downloads real, computed data
client-side — no server round-trip needed since the data layer already returns full result
sets.

- **Module 10 — Settings** ✓ four tabs: **Business profile** (name, industry, currency, tax
  rate, monogram — edits apply live everywhere that business's data is shown, e.g. Checkout's
  tax calculation); **Team** (unchanged from Module 3, now alongside the rest of settings);
  **Product fields** — the editor Module 4 was missing: add/remove/reorder the custom
  attribute fields a business's product form shows (owner-only); and **Modules** — the
  brief's phase-2 feature list (table management, appointment billing, multi-branch, low-stock
  notifications, offline POS) shown as **visible-but-disabled toggles** so the roadmap is
  honest about what exists today (owner-only).
- Next: **Module 11 — Marketing/landing page** (the final frontend module).

### Try the product-fields editor

Open **Settings → Product fields** while on Meridian Pharmacy — you'll see "Expiry date" and
"Batch number." Add a new field (e.g. "Manufacturer"), save, then go to **Products → Add
product** — the new field appears in the form immediately. Reorder fields with the up/down
arrows; removing a field removes it from new product forms (existing product data for that
key is left alone, matching "never lose data" — it just stops being editable through the UI
until the field is re-added).

### Try editing the business profile

Settings → Business profile → change the tax rate → Save. Go to **Checkout** and ring up a
sale — the new tax rate applies immediately, since Checkout reads `business.taxRate` live
rather than from a cached snapshot. The business switcher's logo monogram also updates.

- **Module 11 — Marketing/landing page** ✓ the public site: `/` (animated hero, a live
  app-preview with switchable Dashboard/Checkout/Reports tabs, an industry strip, a feature
  grid, a closing CTA), `/features` (one section per module with the same live preview), and
  `/pricing` (three illustrative tiers with a monthly/annual toggle). This is the only surface
  with the richer landing-page motion the brief calls for — drifting gradient blobs in the
  hero, scroll-triggered fade-ups on every section — while the app itself stays calm. Root
  routing changed: `/` now serves the real landing page instead of redirecting to `/app`.

## All 11 frontend modules are complete

| # | Module | Status |
|---|---|---|
| 1 | Foundations | ✓ |
| 2 | Auth | ✓ |
| 3 | Onboarding | ✓ |
| 4 | Products & categories | ✓ |
| 5 | Inventory | ✓ |
| 6 | POS checkout | ✓ |
| 7 | Customers | ✓ |
| 8 | Suppliers & purchase orders | ✓ |
| 9 | Reporting dashboard | ✓ |
| 10 | Settings | ✓ |
| 11 | Marketing/landing page | ✓ |

Everything runs against the mock data layer described above. The backend build (Spring Boot,
per the original brief) is next — see `src/lib/api/*` for the exact contracts (zod schemas)
each endpoint needs to satisfy, since the frontend was deliberately built to define that
contract rather than guess at it after the fact.

### A note on the "genuine screenshots" requirement

The brief asks for the marketing site to use real screenshots once the app exists. This
environment has no way to render the app in a browser and capture an actual screenshot, so
the `AppPreview` component instead **recreates** the Dashboard, Checkout, and Reports screens
using the exact same components, CSS variables, and copy as the real screens — accurate to
the product in proportion and data shape, just not a literal pixel-for-pixel capture. If you
want true screenshots, the cleanest path is running the app locally and swapping `AppPreview`
for `<img>` tags pointing at exported PNGs.

## How auth works (and how it swaps to real JWT)

`src/lib/api/auth.ts` mirrors the real endpoints (`/auth/login`,
`/auth/forgot-password`, `/auth/reset-password`). In mock mode it validates against
seeded identities and returns `{ accessToken, user, businessIds }`. The session is
held in a persisted Zustand store (`src/lib/store/auth.ts`) with a `hydrated` flag so
guards never redirect before localStorage is read.

Route protection lives in `AuthGuard` (wraps the `/app` shell): unauthenticated →
`/login?from=…`; authenticated-but-wrong-role → an access-denied screen. Allowed roles
per route are derived from the nav model (`src/lib/access.ts`) so UI visibility and
guard rules can't drift apart.

When the backend is ready: set `NEXT_PUBLIC_USE_MOCKS=false` + `NEXT_PUBLIC_API_BASE`,
attach the access token in the client's `real()` fetch, and nothing in the screens
changes.

## Structure

```
src/
  app/
    (marketing)/      # /, /features, /pricing — public site, no app chrome, no auth guard
    (auth)/           # /login, /forgot-password, /reset-password (no app chrome)
    app/              # authenticated shell: /app + module routes (real segment)
    onboarding/       # /onboarding — public signup wizard (own full-screen layout)
    layout.tsx        # fonts, theme, providers
  components/
    auth/             # auth-shell, auth-card, login/forgot/reset forms
    onboarding/       # onboarding-wizard (3-step signup)
    team/             # team-manager (invite, role, status)
    products/         # category-tree-panel, product-form, attribute-fields
    inventory/        # receive-stock-form, adjust-stock-form, stock-history
    checkout/         # product-grid, cart-panel, quantity-stepper, discount-editor,
                       # held-carts-strip, payment-panel, receipt-view, customer-picker
    customers/        # customer-form, purchase-history
    suppliers/        # supplier-form, po-form, po-detail
    reports/          # report-stat, sales-report, inventory-report, profit-report, cashier-report
    settings/         # business-profile-form, product-fields-editor, module-toggles
    marketing/        # site-header, site-footer, hero, app-preview, feature-grid,
                       # industry-strip, cta-section, fade-in
    app/              # sidebar, topbar, switcher, auth-guard, stat-card, sales-chart
    ui/               # button, card, badge, input, select, drawer, tooltip, dropdown, states
  lib/
    api/              # types · catalog-types · attribute-schemas · inventory-types
                       # · sales-types · customer-types · supplier-types · mock-data
                       # · client · auth · onboarding · team · catalog · inventory
                       # · sales · customers · suppliers · reports
    store/            # zustand: auth (persisted), workspace (persisted), tenant, ui, cart
    pricing.ts         # pure discount/tax math — unit-tested independent of React
    export-csv.ts     # client-side CSV generation, used by every exportable report
    access.ts         # route → roles (mirrors backend authorization)
    category-tree.ts  # nested-category helpers (build tree, flatten, path)
    constants.ts      # industries, currencies, role labels
    hooks.ts · nav.ts · utils.ts
```

## Notes

- Routing fix carried in from Module 1: the app was under a `(app)` route *group*
  (parentheses), which Next strips from the URL — it put pages at `/checkout` and
  collided with `/`. It's now a real `app` segment, so the app correctly lives at
  `/app/*`.
- Dashboard charts are hand-rolled SVG; Recharts comes in at Module 9 (Reports).
- `npm audit` shows 2 moderate findings from a build-time `postcss` transitive bundled
  inside Next; the only proposed fix is an invalid downgrade to Next 9, so it's left.
  The request-level Next CVE is patched (pinned to 15.5.19).
