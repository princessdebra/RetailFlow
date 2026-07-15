"use client";

import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Download } from "lucide-react";
import { reportsApi, type SalesReport } from "@/lib/api/reports";
import { formatMoney, formatNumber } from "@/lib/utils";
import { downloadCsv } from "@/lib/export-csv";
import { Card, CardHeader, CardTitle, CardContent, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { ReportStat } from "./report-stat";

export function SalesReportSection({ businessId, currency }: { businessId: string; currency: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["report-sales", businessId],
    queryFn: () => reportsApi.salesReport(businessId),
  });

  if (isLoading) return <LoadingBlock />;
  if (!data || data.rows.length === 0) {
    return (
      <Card>
        <EmptyState
          title="No sales data yet"
          description="Complete some sales at checkout to see your revenue reports here."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ReportStat label="Total revenue" value={formatMoney(data.totalRevenue, currency)} />
        <ReportStat label="Transactions" value={formatNumber(data.totalTransactions)} />
        <ReportStat label="Avg. order value" value={formatMoney(data.avgOrderValue, currency)} />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Daily revenue</CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadCsv(data.rows, "sales-report.csv", [
                { key: "date", label: "Date" },
                { key: "revenue", label: "Revenue" },
                { key: "transactions", label: "Transactions" },
                { key: "avgOrderValue", label: "Avg Order Value" },
              ])
            }
          >
            <Download className="size-4" /> Export CSV
          </Button>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.rows} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 4" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(d: string) => d.slice(5)}
                tick={{ fill: "hsl(var(--muted-fg))", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v: number) => `${(v / 1000).toFixed(v >= 1000 ? 1 : 0)}k`}
                tick={{ fill: "hsl(var(--muted-fg))", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--surface))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 13,
                }}
                formatter={(value: number) => [formatMoney(value, currency), "Revenue"]}
                labelFormatter={(l: string) => l}
              />
              <Bar dataKey="revenue" fill="hsl(var(--brand))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Daily breakdown</CardTitle></CardHeader>
        <CardContent className="pt-0">
          <DataTable data={data} currency={currency} />
        </CardContent>
      </Card>
    </div>
  );
}

function DataTable({ data, currency }: { data: SalesReport; currency: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-caption uppercase text-muted-fg">
            <th className="px-3 py-2 font-semibold">Date</th>
            <th className="px-3 py-2 text-right font-semibold">Revenue</th>
            <th className="px-3 py-2 text-right font-semibold">Transactions</th>
            <th className="px-3 py-2 text-right font-semibold">AOV</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={r.date} className="border-b border-border/60 last:border-0">
              <td className="px-3 py-2.5 font-medium">{r.date}</td>
              <td className="px-3 py-2.5 text-right tnum">{formatMoney(r.revenue, currency)}</td>
              <td className="px-3 py-2.5 text-right tnum">{r.transactions}</td>
              <td className="px-3 py-2.5 text-right tnum text-muted-fg">{formatMoney(r.avgOrderValue, currency)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-border font-semibold">
            <td className="px-3 py-2.5">Total</td>
            <td className="px-3 py-2.5 text-right tnum">{formatMoney(data.totalRevenue, currency)}</td>
            <td className="px-3 py-2.5 text-right tnum">{data.totalTransactions}</td>
            <td className="px-3 py-2.5 text-right tnum text-muted-fg">{formatMoney(data.avgOrderValue, currency)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function LoadingBlock() {
  return <Card className="p-6"><Skeleton className="h-[340px] w-full" /></Card>;
}
