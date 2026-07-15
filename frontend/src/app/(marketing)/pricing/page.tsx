"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FadeIn } from "@/components/marketing/fade-in";

const TIERS = [
  {
    name: "Starter",
    blurb: "A single till, one cashier at a time.",
    monthly: 19,
    annual: 15,
    features: [
      "1 till / register",
      "Up to 500 products",
      "Core POS checkout",
      "Inventory & low-stock alerts",
      "Customer profiles & loyalty",
      "Email support",
    ],
  },
  {
    name: "Growth",
    blurb: "For a shop with a small team and real stock to manage.",
    monthly: 49,
    annual: 39,
    highlighted: true,
    features: [
      "Up to 5 tills",
      "Unlimited products",
      "Everything in Starter",
      "Suppliers & purchase orders",
      "Full reporting suite + CSV export",
      "Role-based staff accounts",
      "Priority support",
    ],
  },
  {
    name: "Business",
    blurb: "Multiple counters, more oversight, more history.",
    monthly: 99,
    annual: 79,
    features: [
      "Unlimited tills",
      "Everything in Growth",
      "Custom product fields per business",
      "Cashier performance reporting",
      "Extended audit log retention",
      "Dedicated onboarding session",
    ],
  },
];

export default function PricingPage() {
  const [annual, setAnnual] = React.useState(true);

  return (
    <div className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
      <FadeIn className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold tracking-tight">Simple pricing, per till</h1>
        <p className="mt-3 text-muted-fg">
          Every plan includes the full POS, inventory, and customer tools — higher tiers add
          more tills, more reporting depth, and more configuration.
        </p>
      </FadeIn>

      <FadeIn delay={80} className="mt-8 flex items-center justify-center gap-3">
        <span className={cn("text-sm font-medium", !annual && "text-fg", annual && "text-muted-fg")}>
          Monthly
        </span>
        <button
          onClick={() => setAnnual((a) => !a)}
          role="switch"
          aria-checked={annual}
          className={cn(
            "relative h-6 w-11 rounded-full transition-colors",
            annual ? "bg-brand" : "bg-border"
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform",
              annual ? "translate-x-[22px]" : "translate-x-0.5"
            )}
          />
        </button>
        <span className={cn("text-sm font-medium", annual && "text-fg", !annual && "text-muted-fg")}>
          Annual <span className="text-success">(save ~20%)</span>
        </span>
      </FadeIn>

      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {TIERS.map((tier, i) => (
          <FadeIn key={tier.name} delay={i * 80}>
            <div
              className={cn(
                "flex h-full flex-col rounded-2xl border p-6",
                tier.highlighted
                  ? "border-brand bg-brand-subtle/40 shadow-lg ring-1 ring-brand"
                  : "border-border bg-surface"
              )}
            >
              {tier.highlighted && (
                <span className="mb-3 w-fit rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-brand-fg">
                  Most popular
                </span>
              )}
              <h2 className="text-lg font-semibold">{tier.name}</h2>
              <p className="mt-1 text-sm text-muted-fg">{tier.blurb}</p>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="tnum text-3xl font-bold">${annual ? tier.annual : tier.monthly}</span>
                <span className="text-sm text-muted-fg">/ till / month</span>
              </div>
              <ul className="mt-5 flex-1 space-y-2.5">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button asChild className="mt-6" variant={tier.highlighted ? "primary" : "outline"}>
                <Link href="/onboarding">
                  Start free trial <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </FadeIn>
        ))}
      </div>

      <FadeIn delay={200} className="mx-auto mt-14 max-w-2xl text-center text-sm text-muted-fg">
        Every plan starts with a free trial — no credit card needed to set up your workspace
        and try the full product.
      </FadeIn>
    </div>
  );
}
