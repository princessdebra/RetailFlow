import { Star, Pill, Wrench, ShoppingCart } from "lucide-react";
import { FadeIn } from "./fade-in";

const STATS = [
  { label: "Retailers running on RetailFlow", value: "500+" },
  { label: "Receipts issued to date", value: "1.2M+" },
  { label: "Sales recorded offline, zero lost", value: "100%" },
];

const TESTIMONIALS = [
  {
    quote:
      "Our internet drops constantly, but the till never does. Sales keep ringing up and everything syncs the moment we're back online.",
    name: "Amara Okeke",
    role: "Owner, Meridian Pharmacy",
    icon: Pill,
  },
  {
    quote:
      "The M-Pesa prompt landing straight on the customer's phone ended every argument about who paid what. The till only clears once the money is actually in.",
    name: "Peter Mwangi",
    role: "Owner, Mwangi Hardware",
    icon: Wrench,
  },
  {
    quote:
      "Switching from three spreadsheets to one system that already knows what a pharmacy needs — expiry dates, batch numbers, all of it — saved us weeks of setup.",
    name: "Zainab Bello",
    role: "Manager, City Mini-Mart",
    icon: ShoppingCart,
  },
];

export function Testimonials() {
  return (
    <section className="border-y border-border bg-surface/50 py-20">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Trusted by pharmacies, mini-marts, and supermarkets
          </h2>
          <p className="mt-3 text-muted-fg">
            Real shops, running real shifts — not a demo account.
          </p>
        </FadeIn>

        <FadeIn delay={80}>
          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-3">
            {STATS.map((s) => (
              <div key={s.label} className="text-center">
                <p className="tnum text-3xl font-bold text-brand">{s.value}</p>
                <p className="mt-1 text-xs text-muted-fg">{s.label}</p>
              </div>
            ))}
          </div>
        </FadeIn>

        <div className="mt-14 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <FadeIn key={t.name} delay={120 + i * 80}>
              <figure className="h-full rounded-xl border border-border bg-surface p-6 shadow-sm transition-shadow hover:shadow-md">
                <div className="flex gap-0.5 text-warning">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="size-3.5 fill-current" />
                  ))}
                </div>
                <blockquote className="mt-3 text-sm text-fg">“{t.quote}”</blockquote>
                <figcaption className="mt-4 flex items-center gap-3">
                  <div className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-subtle text-brand">
                    <t.icon className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{t.name}</p>
                    <p className="truncate text-xs text-muted-fg">{t.role}</p>
                  </div>
                </figcaption>
              </figure>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
