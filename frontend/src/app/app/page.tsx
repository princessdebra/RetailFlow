"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Rows2, Rows3, AlertTriangle, PackageCheck, LineChart as LineChartIcon, ArrowRight } from "lucide-react";
import { api } from "@/lib/api/client";
import { inventoryApi } from "@/lib/api/inventory";
import { useTenant } from "@/lib/store/tenant";
import { useUi } from "@/lib/store/ui";
import { useActiveBusiness } from "@/lib/hooks";
import { cn, formatMoney, timeAgo } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent, Badge, Skeleton } from "@/components/ui/card";
import { StatCard, StatCardSkeleton } from "@/components/app/stat-card";
import { SalesChart } from "@/components/app/sales-chart";
import { SetupChecklist } from "@/components/app/setup-checklist";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

const METHOD_TONE = {
  cash: "neutral",
  card: "info",
  mobile: "brand",
  transfer: "warning",
  split: "success",
} as const;

export default function DashboardPage() {
  const businessId = useTenant((s) => s.activeBusinessId);
  const { business } = useActiveBusiness();
  const currency = business?.currency ?? "USD";
  const density = useUi((s) => s.density);
  const toggleDensity = useUi((s) => s.toggleDensity);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["dashboard", businessId],
    queryFn: () => api.getDashboardSummary(businessId),
  });

  // Low stock is sourced live from the inventory ledger (Module 5) so this
  // panel can never drift from the truth shown on the Inventory page.
  const stockQuery = useQuery({
    queryKey: ["stock-levels", businessId],
    queryFn: () => inventoryApi.listStockLevels(businessId),
  });
  const lowStockAll = (stockQuery.data ?? [])
    .filter((s) => s.onHand <= s.product.reorderLevel)
    .sort((a, b) => a.onHand - b.onHand);
  const lowStock = lowStockAll.slice(0, 6);

  const rowPad = density === "compact" ? "py-1.5" : "py-2.5";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-fg">
            {business ? `Today at ${business.name}` : "Loading…"}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={toggleDensity}>
          {density === "compact" ? <Rows3 className="size-4" /> : <Rows2 className="size-4" />}
          {density === "compact" ? "Comfortable" : "Compact"}
        </Button>
      </div>

      {isError ? (
        <Card>
          <ErrorState onRetry={() => refetch()} />
        </Card>
      ) : (
        <>
          {businessId && <SetupChecklist businessId={businessId} />}

          {/* KPI cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
              : data!.stats.map((s) => {
                  // "Low stock items" is overridden with the live ledger-derived
                  // count so this card can't disagree with the panel below it.
                  const stat =
                    s.label === "Low stock items" && stockQuery.data
                      ? { ...s, value: lowStockAll.length, delta: null }
                      : s;
                  return <StatCard key={s.label} stat={stat} currency={currency} />;
                })}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Sales over time */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Sales over time</CardTitle>
                <span className="text-caption uppercase text-muted-fg">Last 14 days</span>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-[220px] w-full" />
                ) : data!.salesSeries.length === 0 ? (
                  <EmptyState
                    icon={LineChartIcon}
                    title="No sales to chart yet"
                    description="Once you start ringing up sales, your daily revenue trend appears here."
                  />
                ) : (
                  <SalesChart data={data!.salesSeries} currency={currency} />
                )}
              </CardContent>
            </Card>

            {/* Low stock */}
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Low stock</CardTitle>
                <Link
                  href="/app/inventory"
                  className="flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                >
                  View all <ArrowRight className="size-3" />
                </Link>
              </CardHeader>
              <CardContent className="space-y-1">
                {stockQuery.isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))
                ) : lowStock.length === 0 ? (
                  <EmptyState
                    icon={PackageCheck}
                    title="Everything in stock"
                    description="No products are below their reorder level."
                  />
                ) : (
                  lowStock.map(({ product, onHand }) => {
                    const out = onHand === 0;
                    return (
                      <Link
                        key={product.id}
                        href="/app/inventory"
                        className="flex items-center justify-between gap-3 rounded-md px-2 py-2 hover:bg-surface-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{product.name}</p>
                          <p className="truncate text-xs text-muted-fg">{product.sku}</p>
                        </div>
                        <Badge tone={out ? "danger" : "warning"}>
                          <AlertTriangle className="size-3" />
                          <span className="tnum">{onHand}</span>
                          {out ? "out" : `/ ${product.reorderLevel}`}
                        </Badge>
                      </Link>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent sales */}
          <Card>
            <CardHeader>
              <CardTitle>Recent sales</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : data!.recentSales.length === 0 ? (
                <EmptyState title="No sales yet" description="Sales will appear here as your cashiers ring them up." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-caption uppercase text-muted-fg">
                        <th className="px-2 pb-2 font-semibold">Receipt</th>
                        <th className="px-2 pb-2 font-semibold">Customer</th>
                        <th className="px-2 pb-2 font-semibold">Cashier</th>
                        <th className="px-2 pb-2 font-semibold">Method</th>
                        <th className="px-2 pb-2 text-right font-semibold">Total</th>
                        <th className="px-2 pb-2 text-right font-semibold">When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data!.recentSales.map((s) => (
                        <tr key={s.id} className="border-b border-border/60 last:border-0">
                          <td className={cn("px-2 tnum font-medium", rowPad)}>{s.receiptNo}</td>
                          <td className={cn("px-2", rowPad)}>{s.customer ?? "Walk-in"}</td>
                          <td className={cn("px-2 text-muted-fg", rowPad)}>{s.cashier}</td>
                          <td className={cn("px-2", rowPad)}>
                            <Badge tone={METHOD_TONE[s.method]}>{s.method}</Badge>
                          </td>
                          <td className={cn("px-2 text-right tnum font-semibold", rowPad)}>
                            {formatMoney(s.total, currency)}
                          </td>
                          <td className={cn("px-2 text-right tnum text-muted-fg", rowPad)}>
                            {timeAgo(s.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
