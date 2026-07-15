"use client";

import { TrendingUp, TrendingDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/card";
import { cn, formatMoney, formatNumber } from "@/lib/utils";
import type { StatTrend } from "@/lib/api/types";

function Sparkline({ points, positive }: { points: number[]; positive: boolean }) {
  const w = 96;
  const h = 32;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const step = w / (points.length - 1);
  const d = points
    .map((p, i) => {
      const x = i * step;
      const y = h - ((p - min) / span) * (h - 4) - 2;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const stroke = positive ? "hsl(var(--success))" : "hsl(var(--danger))";
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      <path d={d} fill="none" stroke={stroke} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StatCard({
  stat,
  currency,
}: {
  stat: Omit<StatTrend, "delta"> & { delta: number | null };
  currency: string;
}) {
  const hasTrend = stat.delta !== null;
  const positive = hasTrend ? stat.delta! >= 0 : true;
  const value =
    stat.format === "money"
      ? formatMoney(stat.value, currency)
      : formatNumber(stat.value);

  return (
    <Card className="flex flex-col justify-between p-5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm text-muted-fg">{stat.label}</span>
        {hasTrend && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium",
              positive ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger"
            )}
          >
            {positive ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
            {Math.abs(stat.delta! * 100).toFixed(1)}%
          </span>
        )}
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <span className="tnum text-2xl font-semibold tracking-tight">{value}</span>
        <Sparkline points={stat.spark} positive={positive} />
      </div>
    </Card>
  );
}

export function StatCardSkeleton() {
  return (
    <Card className="p-5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-4 h-7 w-28" />
    </Card>
  );
}
