import Link from "next/link";
import {
  ScanLine,
  Boxes,
  Package,
  Users,
  Truck,
  BarChart3,
  ArrowRight,
} from "lucide-react";
import { AppPreview } from "@/components/marketing/app-preview";
import { IndustryStrip } from "@/components/marketing/industry-strip";
import { FadeIn } from "@/components/marketing/fade-in";
import { Button } from "@/components/ui/button";

const SECTIONS = [
  {
    icon: ScanLine,
    title: "Checkout built for a busy till",
    body: "The product grid stays touch-friendly with large tap targets, and the search box stays focused so a barcode scanner just works — scan and it's in the cart. Apply a discount per line or for the whole order, in percent or a fixed amount, and watch tax recalculate live. Split a single sale across cash, card, mobile money, and bank transfer. Park a sale mid-ring with Hold and come back to it without losing the cart.",
  },
  {
    icon: Boxes,
    title: "Inventory you can actually trust",
    body: "Every stock change — a delivery received, a manual correction, a completed sale — writes one immutable entry to a ledger. Nothing is ever edited or deleted after the fact. On-hand counts are always the sum of that ledger, so Checkout, Inventory, Products, and the dashboard can never quietly disagree with each other.",
  },
  {
    icon: Package,
    title: "Product fields that match your shop",
    body: "A pharmacy's products need an expiry date and batch number. An electronics shop needs a serial number. RetailFlow doesn't hard-code either — each business configures its own extra fields from Settings, and the same product form, the same table, and the same catalog logic just renders whatever fields apply.",
  },
  {
    icon: Users,
    title: "Customers who keep coming back",
    body: "Every customer gets a profile, a purchase history pulled straight from real sales, and loyalty points that accrue automatically. Pick a customer from checkout in two taps, or quick-add a new one mid-sale without losing your place in the cart.",
  },
  {
    icon: Truck,
    title: "Suppliers and purchase orders",
    body: "Draft a PO against a supplier with multiple line items, send it, and receive it when stock arrives — receiving writes straight into the same inventory ledger Checkout uses, so there's never a second source of truth for stock.",
  },
  {
    icon: BarChart3,
    title: "Reports that trace back to something real",
    body: "Sales, inventory valuation, gross profit and margin, and per-cashier performance are all computed live from the same sales and inventory records the rest of the app uses — never a separate snapshot that can drift out of date. Every table exports to CSV.",
  },
];

export default function FeaturesPage() {
  return (
    <>
      <div className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-bold tracking-tight">Built module by module</h1>
          <p className="mt-3 text-muted-fg">
            Every screen below is a working part of the product, not a mockup of one.
          </p>
        </FadeIn>

        <FadeIn delay={120} className="mt-12">
          <AppPreview />
        </FadeIn>

        <div className="mt-20 space-y-14">
          {SECTIONS.map((s, i) => (
            <FadeIn key={s.title} delay={i * 40}>
              <div className="grid items-start gap-6 sm:grid-cols-[auto_1fr]">
                <div className="grid size-12 place-items-center rounded-xl bg-brand-subtle text-brand">
                  <s.icon className="size-6" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">{s.title}</h2>
                  <p className="mt-2 max-w-2xl text-muted-fg">{s.body}</p>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>

      <IndustryStrip />

      <FadeIn className="py-16 text-center" delay={100}>
        <Button asChild size="lg">
          <Link href="/onboarding">
            Start your free trial <ArrowRight className="size-4" />
          </Link>
        </Button>
      </FadeIn>
    </>
  );
}
