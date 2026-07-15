"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowUpCircle, ArrowDownCircle, History } from "lucide-react";
import { inventoryApi } from "@/lib/api/inventory";
import { ADJUSTMENT_REASON_LABEL } from "@/lib/api/inventory-types";
import { cn, timeAgo } from "@/lib/utils";
import { Skeleton } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";

const TYPE_LABEL: Record<string, string> = {
  receipt: "Stock received",
  adjustment: "Manual adjustment",
  sale: "Sale",
  po_receipt: "Purchase order received",
};

export function StockHistory({ businessId, productId }: { businessId: string; productId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["inventory-tx", businessId, productId],
    queryFn: () => inventoryApi.listTransactions(businessId, productId),
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="No stock movements yet"
        description="Receipts, sales, and adjustments for this product will appear here."
      />
    );
  }

  return (
    <ul className="space-y-1">
      {data.map((tx) => {
        const positive = tx.quantityDelta > 0;
        return (
          <li key={tx.id} className="flex items-start gap-3 rounded-md px-2 py-2 hover:bg-surface-2">
            <div className={cn("mt-0.5", positive ? "text-success" : "text-danger")}>
              {positive ? <ArrowUpCircle className="size-4" /> : <ArrowDownCircle className="size-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{TYPE_LABEL[tx.type]}</p>
                <p className={cn("tnum text-sm font-semibold", positive ? "text-success" : "text-danger")}>
                  {positive ? "+" : ""}{tx.quantityDelta}
                </p>
              </div>
              <p className="text-xs text-muted-fg">
                {tx.reason && `${ADJUSTMENT_REASON_LABEL[tx.reason]} · `}
                {tx.reference && `${tx.reference} · `}
                {tx.performedBy} · {timeAgo(tx.createdAt)} ago
              </p>
              {tx.note && <p className="mt-0.5 text-xs text-muted-fg italic">“{tx.note}”</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
