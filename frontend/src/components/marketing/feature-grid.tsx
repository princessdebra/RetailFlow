import {
  ScanLine,
  Boxes,
  Package,
  Users,
  Truck,
  BarChart3,
  ShieldCheck,
  Layers,
  Smartphone,
  WifiOff,
  BadgeCheck,
  Sparkles,
} from "lucide-react";
import { FadeIn } from "./fade-in";

const FEATURES = [
  {
    icon: Smartphone,
    title: "Mobile money that confirms itself",
    description: "Push an M-Pesa prompt to the customer's phone — the till only rings up the sale once the payment actually lands. No more trusting a screenshot.",
  },
  {
    icon: WifiOff,
    title: "The till never stops",
    description: "Lose the internet mid-shift and keep selling — sales are saved on the device and sync automatically the moment you reconnect, with no double charges.",
  },
  {
    icon: BadgeCheck,
    title: "KRA-compliant receipts",
    description: "Every sale is signed by the tax authority (eTIMS in Kenya, FIRS in Nigeria) with a control code and a scannable QR — compliance handled, automatically.",
  },
  {
    icon: Sparkles,
    title: "Your shop tells you what to restock",
    description: "RetailFlow watches how fast each product sells and flags what's about to run out — with a suggested quantity that turns into a purchase order in one tap.",
  },
  {
    icon: ScanLine,
    title: "Barcode-first checkout",
    description: "Scan, tap, or search. Split tender across cash, card, mobile money, and bank transfer. Hold a sale and resume it later.",
  },
  {
    icon: Boxes,
    title: "Real inventory, not guesses",
    description: "Every stock change is an immutable, audited entry — receipts, adjustments, and sales all feed one ledger.",
  },
  {
    icon: Package,
    title: "Fields that fit your shop",
    description: "Expiry dates for a pharmacy, serial numbers for electronics, variants for cosmetics — same product form, configured per business.",
  },
  {
    icon: Users,
    title: "Customers & loyalty",
    description: "Purchase history and auto-calculated loyalty points, searchable right from the checkout screen.",
  },
  {
    icon: Truck,
    title: "Suppliers & purchase orders",
    description: "Draft, send, and receive POs — receiving updates your stock levels automatically.",
  },
  {
    icon: BarChart3,
    title: "Reports that mean it",
    description: "Sales, inventory valuation, profit margin, and cashier performance — every number traces back to a real transaction.",
  },
  {
    icon: ShieldCheck,
    title: "Role-based access",
    description: "Owners, managers, cashiers, and inventory clerks each see exactly what their role allows — enforced in the UI and the API.",
  },
  {
    icon: Layers,
    title: "One system, every industry",
    description: "Pharmacies, hardware stores, electronics, cosmetics, books, and mini supermarkets all run on the same core — no per-vertical rebuilds.",
  },
];

export function FeatureGrid() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
      <FadeIn className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Everything a counter needs, nothing it doesn't
        </h2>
        <p className="mt-3 text-muted-fg">
          Built module by module so each screen actually works, not just looks the part.
        </p>
      </FadeIn>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f, i) => (
          <FadeIn key={f.title} delay={i * 60}>
            <div className="group h-full rounded-xl border border-border bg-surface p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
              <div className="grid size-10 place-items-center rounded-lg bg-brand-subtle text-brand transition-transform duration-200 group-hover:scale-110">
                <f.icon className="size-5" />
              </div>
              <h3 className="mt-3 text-sm font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-fg">{f.description}</p>
            </div>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}
