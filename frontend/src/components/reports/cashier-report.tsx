"use client";

import { useQuery } from "@tanstack/react-query";
import { Download, Users } from "lucide-react";
import { reportsApi } from "@/lib/api/reports";
import { formatMoney, formatNumber } from "@/lib/utils";
import { downloadCsv } from "@/lib/export-csv";
import { Card, CardHeader, CardTitle, CardContent, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export function CashierReportSection({ businessId, currency }: { businessId: string; currency: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["report-cashier", businessId],
    queryFn: () => reportsApi.cashierReport(businessId),
  });

  if (isLoading) return <Card className="p-6"><Skeleton className="h-[200px] w-full" /></Card>;
  if (!data || data.rows.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Users}
          title="No cashier data yet"
          description="Sales will be attributed to the cashier who completed them."
        />
      </Card>
    );
  }

  const topCashier = data.rows[0];

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Cashier performance</CardTitle>
          {topCashier && (
            <p className="mt-1 text-sm text-muted-fg">
              Top performer: <span className="font-medium text-fg">{topCashier.cashierName}</span> with{" "}
              <span className="tnum font-medium text-fg">{formatMoney(topCashier.totalRevenue, currency)}</span> in sales
            </p>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            downloadCsv(data.rows, "cashier-report.csv", [
              { key: "cashierName", label: "Cashier" },
              { key: "salesCount", label: "Sales" },
              { key: "totalRevenue", label: "Revenue" },
              { key: "avgOrderValue", label: "Avg Order Value" },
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
                <th className="px-3 py-2 font-semibold">Cashier</th>
                <th className="px-3 py-2 text-right font-semibold">Sales</th>
                <th className="px-3 py-2 text-right font-semibold">Revenue</th>
                <th className="px-3 py-2 text-right font-semibold">AOV</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.cashierId} className="border-b border-border/60 last:border-0">
                  <td className="px-3 py-2.5 font-medium">{r.cashierName}</td>
                  <td className="px-3 py-2.5 text-right tnum">{r.salesCount}</td>
                  <td className="px-3 py-2.5 text-right tnum font-medium">{formatMoney(r.totalRevenue, currency)}</td>
                  <td className="px-3 py-2.5 text-right tnum text-muted-fg">{formatMoney(r.avgOrderValue, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
