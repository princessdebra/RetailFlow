"use client";

import { useQuery } from "@tanstack/react-query";
import { Receipt, History } from "lucide-react";
import { customerApi } from "@/lib/api/customers";
import { formatMoney, timeAgo } from "@/lib/utils";
import { Skeleton } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";

export function PurchaseHistory({
  businessId,
  customerId,
  currency,
}: {
  businessId: string;
  customerId: string;
  currency: string;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ["purchases", businessId, customerId],
    queryFn: () => customerApi.purchases(businessId, customerId),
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
        title="No purchases yet"
        description="Sales linked to this customer will appear here."
      />
    );
  }

  return (
    <ul className="space-y-1">
      {data.map((row) => (
        <li
          key={row.saleId}
          className="flex items-center justify-between gap-3 rounded-md px-2 py-2.5 hover:bg-surface-2"
        >
          <div className="flex items-center gap-3">
            <div className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-2 text-muted-fg">
              <Receipt className="size-4" />
            </div>
            <div>
              <p className="text-sm font-medium">{row.receiptNo}</p>
              <p className="text-xs text-muted-fg">
                {row.itemCount} item{row.itemCount !== 1 ? "s" : ""} · {timeAgo(row.createdAt)} ago
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="tnum text-sm font-semibold">{formatMoney(row.total, currency)}</p>
            <p className="text-xs text-muted-fg">+{row.pointsEarned} pts</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
