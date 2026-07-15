import { Pill, Wrench, Smartphone, Sparkles, BookOpen, ShoppingCart, Shirt, Store, type LucideIcon } from "lucide-react";
import { INDUSTRY_TYPES } from "@/lib/constants";
import { FadeIn } from "./fade-in";

const ICON: Record<string, LucideIcon> = {
  Pharmacy: Pill,
  "Hardware store": Wrench,
  "Electronics store": Smartphone,
  "Cosmetics shop": Sparkles,
  Bookstore: BookOpen,
  "Mini supermarket": ShoppingCart,
  "Clothing & apparel": Shirt,
  "General retail": Store,
};

export function IndustryStrip() {
  return (
    <section className="border-y border-border bg-surface/50 py-12">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <FadeIn className="text-center">
          <p className="text-sm font-medium text-muted-fg">
            One core data model. Configured — not rebuilt — for whatever you sell.
          </p>
        </FadeIn>
        <FadeIn delay={100}>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {INDUSTRY_TYPES.map((type) => {
              const Icon = ICON[type];
              return (
                <span
                  key={type}
                  className="flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium"
                >
                  {Icon && <Icon className="size-3.5 text-brand" aria-hidden />}
                  {type}
                </span>
              );
            })}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
