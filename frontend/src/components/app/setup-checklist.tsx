"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Check, X, Store, Package, ScanLine } from "lucide-react";
import { catalogApi } from "@/lib/api/catalog";
import { salesApi } from "@/lib/api/sales";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

function dismissKey(businessId: string) {
  return `retailflow.setup-checklist.dismissed.${businessId}`;
}

/**
 * Guided first-run checklist: business details are always in place by the
 * time someone lands here (onboarding requires them), so the two steps that
 * actually vary are whether products exist and whether a sale has been rung
 * up. Dismissible per business; reappears for a new business until complete.
 */
export function SetupChecklist({ businessId }: { businessId: string }) {
  const [dismissed, setDismissed] = React.useState(true);

  React.useEffect(() => {
    setDismissed(window.localStorage.getItem(dismissKey(businessId)) === "1");
  }, [businessId]);

  const productsQuery = useQuery({
    queryKey: ["setup-checklist-products", businessId],
    queryFn: () => catalogApi.listProducts(businessId),
  });
  const salesQuery = useQuery({
    queryKey: ["setup-checklist-sales", businessId],
    queryFn: () => salesApi.listSales(businessId),
  });

  const hasProducts = (productsQuery.data?.length ?? 0) > 0;
  const hasSales = (salesQuery.data?.length ?? 0) > 0;

  const steps = [
    { label: "Set up your business", done: true, href: "/app/settings", icon: Store },
    { label: "Add your first product", done: hasProducts, href: "/app/products", icon: Package },
    { label: "Complete your first sale", done: hasSales, href: "/app/checkout", icon: ScanLine },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const complete = doneCount === steps.length;

  if (dismissed || complete || productsQuery.isLoading || salesQuery.isLoading) return null;

  return (
    <Card className="relative overflow-hidden p-5">
      <button
        onClick={() => {
          window.localStorage.setItem(dismissKey(businessId), "1");
          setDismissed(true);
        }}
        className="absolute right-3 top-3 rounded-md p-1 text-muted-fg hover:bg-surface-2 hover:text-fg"
        aria-label="Dismiss setup checklist"
      >
        <X className="size-4" />
      </button>

      <div className="flex items-center justify-between gap-4 pr-6">
        <div>
          <h2 className="text-base font-semibold">Finish setting up RetailFlow</h2>
          <p className="text-sm text-muted-fg">
            {doneCount} of {steps.length} steps completed
          </p>
        </div>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full bg-brand transition-all duration-500"
          style={{ width: `${(doneCount / steps.length) * 100}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {steps.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className={cn(
              "flex items-center gap-2.5 rounded-lg border p-3 transition-colors",
              s.done
                ? "border-success/30 bg-success-subtle/60"
                : "border-border bg-surface hover:bg-surface-2"
            )}
          >
            <div
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full",
                s.done ? "bg-success text-white" : "bg-surface-2 text-muted-fg"
              )}
            >
              {s.done ? <Check className="size-4" /> : <s.icon className="size-3.5" />}
            </div>
            <span className={cn("text-sm font-medium", s.done && "text-success")}>
              {s.label}
            </span>
          </Link>
        ))}
      </div>
    </Card>
  );
}
