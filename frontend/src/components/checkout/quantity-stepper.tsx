"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  onChange,
  max,
  size = "md",
}: {
  value: number;
  onChange: (next: number) => void;
  max?: number;
  size?: "sm" | "md";
}) {
  const atMax = max !== undefined && value >= max;
  const dims = size === "sm" ? "h-7 w-7" : "h-8 w-8";

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        className={cn(
          "grid place-items-center rounded-md border border-border text-muted-fg transition-colors hover:bg-surface-2 hover:text-fg",
          dims
        )}
        aria-label="Decrease quantity"
      >
        <Minus className="size-3.5" />
      </button>
      <span className="tnum w-7 text-center text-sm font-semibold">{value}</span>
      <button
        type="button"
        onClick={() => !atMax && onChange(value + 1)}
        disabled={atMax}
        className={cn(
          "grid place-items-center rounded-md border border-border text-muted-fg transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-40 disabled:hover:bg-transparent",
          dims
        )}
        aria-label="Increase quantity"
        title={atMax ? "No more in stock" : undefined}
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
