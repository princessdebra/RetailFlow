"use client";

import * as React from "react";
import { Percent, DollarSign, X } from "lucide-react";
import type { DiscountType } from "@/lib/api/sales-types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function DiscountEditor({
  discount,
  onChange,
  onClose,
}: {
  discount: { type: DiscountType; value: number } | null;
  onChange: (d: { type: DiscountType; value: number } | null) => void;
  onClose: () => void;
}) {
  const [type, setType] = React.useState<DiscountType>(discount?.type ?? "percent");
  const [value, setValue] = React.useState(discount?.value ? String(discount.value) : "");

  function apply() {
    const n = parseFloat(value);
    if (!value || isNaN(n) || n <= 0) {
      onChange(null);
    } else {
      onChange({ type, value: n });
    }
    onClose();
  }

  return (
    <div className="flex items-center gap-1.5 rounded-md border border-border bg-surface p-1.5 shadow-md">
      <div className="flex rounded-md border border-border p-0.5">
        <button
          type="button"
          onClick={() => setType("percent")}
          className={cn(
            "grid size-7 place-items-center rounded-[5px] transition-colors",
            type === "percent" ? "bg-brand text-brand-fg" : "text-muted-fg hover:bg-surface-2"
          )}
          aria-label="Percent discount"
        >
          <Percent className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setType("fixed")}
          className={cn(
            "grid size-7 place-items-center rounded-[5px] transition-colors",
            type === "fixed" ? "bg-brand text-brand-fg" : "text-muted-fg hover:bg-surface-2"
          )}
          aria-label="Fixed amount discount"
        >
          <DollarSign className="size-3.5" />
        </button>
      </div>
      <Input
        autoFocus
        type="number"
        min="0"
        step="0.01"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && apply()}
        placeholder="0"
        className="h-8 w-20"
      />
      <Button size="sm" className="h-8" onClick={apply}>Apply</Button>
      <Button size="icon" variant="ghost" className="size-8" onClick={onClose} aria-label="Cancel">
        <X className="size-4" />
      </Button>
    </div>
  );
}
