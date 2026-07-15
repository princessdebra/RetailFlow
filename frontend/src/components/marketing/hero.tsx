"use client";

import Link from "next/link";
import { ArrowRight, ScanLine, WifiOff, Smartphone, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

const TRUST_POINTS = [
  { icon: WifiOff, label: "Offline checkout" },
  { icon: Smartphone, label: "M-Pesa payments" },
  { icon: BadgeCheck, label: "KRA eTIMS ready" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Drifting gradient blobs — the richer motion reserved for the marketing
          site only; the app itself stays calm. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[-10%] size-[44rem] -translate-x-1/2 animate-drift rounded-full bg-brand/15 blur-3xl" />
        <div className="absolute right-[5%] top-[20%] size-[28rem] animate-drift-reverse rounded-full bg-success/10 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-16 pt-20 text-center lg:px-8 lg:pt-28">
        <div className="mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-fg animate-fade-in">
          <ScanLine className="size-3.5 text-brand" />
          One POS. Any kind of shop.
        </div>

        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl animate-slide-up">
          Run your shop on one screen,
          <br />
          <span className="text-brand">whatever you sell.</span>
        </h1>

        <p
          className="mx-auto mt-6 max-w-xl text-lg text-muted-fg animate-slide-up"
          style={{ animationDelay: "80ms" }}
        >
          RetailFlow is point-of-sale and inventory built for pharmacies, hardware
          stores, electronics shops, cosmetics, books, and mini supermarkets — one
          system, configured for how your business actually works.
        </p>

        <div
          className="mt-8 flex flex-wrap items-center justify-center gap-3 animate-slide-up"
          style={{ animationDelay: "140ms" }}
        >
          <Button asChild size="lg">
            <Link href="/onboarding">
              Start free trial <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/login">See a live demo</Link>
          </Button>
        </div>

        <p className="mt-4 text-xs text-muted-fg">
          No credit card required · Set up your workspace in under a minute
        </p>

        <div
          className="mx-auto mt-8 flex max-w-xl flex-wrap items-center justify-center gap-2.5 animate-slide-up"
          style={{ animationDelay: "200ms" }}
        >
          {TRUST_POINTS.map((t) => (
            <span
              key={t.label}
              className="flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-fg shadow-sm transition-shadow hover:shadow-md"
            >
              <t.icon className="size-3.5 text-brand" />
              {t.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
