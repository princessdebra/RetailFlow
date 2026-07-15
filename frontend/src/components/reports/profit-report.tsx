"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Download } from "lucide-react";
import { reportsApi } from "@/lib/api/reports";
import { formatMoney } from "@/lib/utils";
import { downloadCsv } from "@/lib/export-csv";
import { Card, CardHeader, CardTitle, CardContent, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { ReportStat } from "./report-stat";

export function ProfitReportSection({ businessId, currency }: { businessId: string; currency: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["report-profit", businessId],
    queryFn: () => reportsApi.profitReport(businessId),
  });

  if (isLoading) return <Card className="p-6"><Skeleton className="h-[340px] w-full" /></Card>;
  if (!data || data.rows.length === 0) {
    return <Card><EmptyState title="No profit data yet" description="Complete some sales to see your margins here." /></Card>;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <ReportStat label="Revenue" value={formatMoney(data.totalRevenue, currency)} />
        <ReportStat label="Cost of goods" value={formatMoney(data.totalCostOfGoods, currency)} />
        <ReportStat
          label="Gross profit"
          value={formatMoney(data.totalGrossProfit, currency)}
          tone={data.totalGrossProfit >= 0 ? "success" : "danger"}
        />
        <ReportStat
          label="Overall margin"
          value={`${(data.overallMargin * 100).toFixed(1)}%`}
          tone={data.overallMargin >= 0.2 ? "success" : data.overallMargin >= 0 ? "warning" : "danger"}
        />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Revenue vs. cost of goods</CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadCsv(data.rows, "profit-report.csv", [
                { key: "date", label: "Date" },
                { key: "revenue", label: "Revenue" },
                { key: "costOfGoods", label: "Cost of Goods" },
                { key: "grossProfit", label: "Gross Profit" },
                { key: "margin", label: "Margin" },
              ])
            }
          >
            <Download className="size-4" /> Export CSV
          </Button>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data.rows} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 4" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(d: string) => d.slice(5)}
                tick={{ fill: "hsl(var(--muted-fg))", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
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
                formatter={(value: number, name: string) => [formatMoney(value, currency), name]}
              />
              <Legend />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="hsl(var(--brand))"
                fill="hsl(var(--brand))"
                fillOpacity={0.12}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="costOfGoods"
                name="COGS"
                stroke="hsl(var(--warning))"
                fill="hsl(var(--warning))"
                fillOpacity={0.08}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="grossProfit"
                name="Gross profit"
                stroke="hsl(var(--success))"
                fill="hsl(var(--success))"
                fillOpacity={0.08}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
