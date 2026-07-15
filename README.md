# RetailFlow POS

A multi-tenant retail point-of-sale and business-management platform. This
repository has two sections:

| Section | Stack | What it is |
| --- | --- | --- |
| [`frontend/`](frontend/) | Next.js 15, React 19, TypeScript, Tailwind | The web app — POS checkout, products, inventory, customers, suppliers, reports, settings, team. |
| [`backend/`](backend/) | Spring Boot 3, Java 21, MySQL 8, Redis 7 | The multi-tenant REST API + database (JWT auth, per-tenant data isolation, Flyway migrations). |

The frontend can run **entirely on its own** against an in-memory mock layer
(no backend needed), or against the real backend by flipping one environment
flag. See each section's notes below.

---

## Run the backend

Requires Docker. From `backend/`:

```bash
cp .env.example .env          # set JWT_SECRET (any 32+ char string for dev)
docker compose up --build     # starts MySQL, Redis, and the API
```

- API: `http://localhost:8080`, health check at `/api/v1/health`.
- Flyway creates the schema and seeds a demo business + owner on first boot.
- Demo login: **amara@meridianrx.example** / **demo1234**.

> Note: the MySQL container publishes host port **3307** (to avoid clashing with
> a local MySQL on 3306). The API talks to MySQL over the Docker network, so
> this only matters if you connect a DB tool from the host.

## Run the frontend

Requires Node. From `frontend/`:

```bash
npm install
npm run dev                   # http://localhost:3000
```

By default the frontend uses its **mock layer** (`NEXT_PUBLIC_USE_MOCKS=true`),
so it runs with no backend. To point it at the real backend, create
`frontend/.env.local`:

```bash
NEXT_PUBLIC_USE_MOCKS=false
NEXT_PUBLIC_API_BASE=http://localhost:8080
```

Then restart `npm run dev`. The app attaches the logged-in user's JWT to every
request automatically.

## How they connect

The frontend's data layer (`frontend/src/lib/api/`) has one switch per module:
mock mode resolves against in-memory fixtures; real mode fetches
`${NEXT_PUBLIC_API_BASE}/api/v1/...` with a `Bearer` token. The DTO shapes are
validated with the same zod schemas the backend was built against, so no screen
changes between the two modes.

## Mobile-money auto-confirmation

A `mobile` tender is never taken on the cashier's word. At checkout the till
opens a **payment intent**, pushes an STK/collect prompt to the customer's
phone, and only unlocks **Complete sale** once the provider (or the built-in
simulator) reports the payment `confirmed`. Checkout then *consumes* that
intent — a confirmed prompt can back exactly one sale and can't be replayed.

- Out of the box `retailflow.mobile-money.provider=simulated`, so the whole
  flow works with **no credentials** — the simulator confirms a prompt a few
  seconds after it's sent. In frontend mock mode this is simulated client-side,
  so it demos with no backend at all.
- For a live Kenyan deployment set `provider=mpesa` and fill the Daraja block
  (`MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`,
  `MPESA_PASSKEY`, `MPESA_CALLBACK_URL`). Safaricom posts the STK result to
  `POST /api/v1/payments/mobile/callback/mpesa` (a deliberately public,
  correlation-id'd endpoint). Paystack (NG) slots in as a second gateway.

## Offline-first checkout

The till keeps working when the network drops. If a checkout can't reach the
server, the sale is written to a durable **IndexedDB queue** on the device and
a provisional receipt is shown so the cashier never stops. A connectivity badge
in the topbar shows offline state and the pending count; on reconnect (or on
next app load) the queue **drains automatically**, and cached stock/sales
refresh.

Safe replay is the crux: every checkout carries a client-generated `clientRef`
(V8 migration adds `sales.client_ref`, unique per business). If the network
dropped *after* the server committed a sale but before the response arrived,
the reconnect replay resolves to the existing sale instead of ringing it up —
and deducting stock — twice. Mobile money is disabled while offline, since an
STK prompt inherently needs a connection.

Frontend pieces live under `frontend/src/lib/offline/` (`queue.ts`,
`checkout.ts`, `sync.ts`); the payment panel calls `submitSale` instead of the
raw API so online and offline share one path.

## Tax e-invoicing (KRA eTIMS / FIRS)

Every completed sale is signed into a **fiscal receipt** by a tax-authority
device and the receipt shows the returned control code plus a scannable QR that
verifies the invoice on the authority's portal. A `FiscalGateway` abstraction
selects the rail:

- `retailflow.fiscal.provider=simulated` (default) signs locally with no
  credentials, so compliant-looking receipts work out of the box for demos.
- `etims` (Kenya, KRA eTIMS) is a config-gated real gateway
  (`ETIMS_BASE_URL`, `ETIMS_API_KEY`, `ETIMS_PIN`, `ETIMS_BRANCH_ID`); `firs`
  (Nigeria) slots in the same way.

Signing is **best-effort and inside the checkout transaction**: a device outage
records a `failed` fiscal receipt (retryable) but never blocks or rolls back a
sale the customer already paid for. The signature (`fiscal_receipts` table, V9)
is embedded in the sale response and re-read on history lookups, so a receipt
reprint still carries its control code and QR.

## Smart reorder

A **Reorder** screen answers "what am I about to run out of, and how much should
I buy?" It pairs each product's on-hand level with the pace it's actually
selling (units/day over a trailing 30-day window) to compute days of cover, flag
what's low or running out, and suggest a quantity that restocks to ~3 weeks of
cover. Selected suggestions turn into a **draft purchase order in one tap** (pick
a supplier — the lines and quantities are pre-filled).

Like the dashboard, this is a **client-side read model**
(`frontend/src/lib/api/reorder.ts`) composed from the real sales + stock
ledgers, so there's no separate backend endpoint to drift out of sync and it
works identically in mock and real mode. A single busy day can't skew the
suggestion — the pace is averaged over at least a week of assumed context.

## Team-invite email

Inviting a teammate (Settings → Team) issues a one-time accept link. By default
email is **off** (`retailflow.mail.enabled=false`): the link is logged and
returned in the response so the owner can share it manually — zero setup. Turn
email on and the invite is delivered automatically.

It's plain **SMTP**, so any free provider works. Set these in `backend/.env`
(then `docker compose ... up -d --build`):

```bash
MAIL_ENABLED=true
MAIL_HOST=smtp.gmail.com        # Gmail example
MAIL_PORT=587
MAIL_USERNAME=you@gmail.com
MAIL_PASSWORD=your-app-password # Gmail: create an App Password (needs 2FA)
MAIL_FROM=YourShop <you@gmail.com>
APP_BASE_URL=http://localhost:3000   # used to build the accept link
```

Free options that work as-is:
- **Gmail** — `smtp.gmail.com:587`, username = your Gmail, password = a Google
  **App Password** (Google Account → Security → 2-Step Verification → App
  passwords). ~500 emails/day.
- **Brevo (Sendinblue)** — `smtp-relay.brevo.com:587`, free 300 emails/day, no
  domain needed; username/password are the SMTP key from the Brevo dashboard.

Sending is best-effort: if SMTP fails, the invite still succeeds and the link
is logged, so a mail outage never blocks adding a teammate.

## Multi-tenancy

Every business-owned row carries a `business_id`, and a Hibernate tenant filter
scopes every query to the authenticated tenant — a business can never read or
write another business's data. New businesses (and their owner accounts) are
created via sign-up; owners invite teammates, who accept via a one-time invite
link to set their name and password.
