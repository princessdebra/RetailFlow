import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FadeIn } from "./fade-in";

export function CtaSection() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
      <FadeIn>
        <div className="relative overflow-hidden rounded-2xl border border-border bg-brand-subtle px-8 py-14 text-center sm:px-16">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 animate-drift"
            style={{
              background:
                "radial-gradient(40rem 24rem at 50% 0%, hsl(var(--brand) / 0.18), transparent 70%)",
            }}
          />
          <h2 className="relative text-3xl font-bold tracking-tight text-brand sm:text-4xl">
            Set up your shop in under a minute
          </h2>
          <p className="relative mx-auto mt-3 max-w-md text-brand/80">
            No credit card, no install — just answer three quick steps and you're at the till.
          </p>
          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/onboarding">
                Start free trial <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/login">Log in instead</Link>
            </Button>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}
