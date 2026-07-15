"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { reportsApi } from "@/lib/api/reports";
import { formatMoney, formatNumber } from "@/lib/utils";
import { downloadCsv } from "@/lib/export-csv";
import { Card, CardHeader, CardTitle, CardContent, Badge, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { ReportStat } from "./report-stat";

const STATUS_LABEL = { in_stock: "In stock", low: "Low stock", out: "Out of stock" } as const;
const STATUS_TONE = { in_stock: "success", low: "warning", out: "danger" } as const;

export function InventoryReportSection({ businessId, currency }: { businessId: string; currency: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["report-inventory", businessId],
    queryFn: () => reportsApi.inventoryReport(businessId),
  });

  if (isLoading) return <Card className="p-6"><Skeleton className="h-[300px] w-full" /></Card>;
  if (!data || data.rows.length === 0) {
    return <Card><EmptyState title="No inventory data" description="Add products and stock to generate this report." /></Card>;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <ReportStat label="Total items on hand" value={formatNumber(data.totalItems)} />
        <ReportStat label="Stock valuation (cost)" value={formatMoney(data.totalStockValue, currency)} />
        <ReportStat label="Low stock" value={String(data.lowStockCount)} tone={data.lowStockCount > 0 ? "warning" : undefined} />
        <ReportStat label="Out of stock" value={String(data.outOfStockCount)} tone={data.outOfStockCount > 0 ? "danger" : undefined} />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Stock levels & valuation</CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadCsv(data.rows, "inventory-report.csv", [
                { key: "sku", label: "SKU" },
                { key: "name", label: "Product" },
                { key: "category", label: "Category" },
                { key: "onHand", label: "On Hand" },
                { key: "costPrice", label: "Cost Price" },
                { key: "sellingPrice", label: "Selling Price" },
                { key: "stockValue", label: "Stock Value" },
                { key: "status", label: "Status" },
              ])
            }
          >
            <Download className="size-4" /> Export CSV
          </Button>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-caption uppercase text-muted-fg">
                  <th className="px-3 py-2 font-semibold">Product</th>
                  <th className="px-3 py-2 font-semibold">Category</th>
                  <th className="px-3 py-2 text-right font-semibold">On hand</th>
                  <th className="px-3 py-2 text-right font-semibold">Cost</th>
                  <th className="px-3 py-2 text-right font-semibold">Value</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.productId} className="border-b border-border/60 last:border-0">
                    <td className="px-3 py-2.5">
                      <p className="font-medium">{r.name}</p>
                      <p className="text-xs text-muted-fg">{r.sku}</p>
                    </td>
                    <td className="px-3 py-2.5 text-muted-fg">{r.category}</td>
                    <td className="px-3 py-2.5 text-right tnum font-medium">{r.onHand}</td>
                    <td className="px-3 py-2.5 text-right tnum text-muted-fg">{formatMoney(r.costPrice, currency)}</td>
                    <td className="px-3 py-2.5 text-right tnum font-medium">{formatMoney(r.stockValue, currency)}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border font-semibold">
                  <td colSpan={2} className="px-3 py-2.5">Total</td>
                  <td className="px-3 py-2.5 text-right tnum">{formatNumber(data.totalItems)}</td>
                  <td className="px-3 py-2.5" />
                  <td className="px-3 py-2.5 text-right tnum">{formatMoney(data.totalStockValue, currency)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
