"use client";

import * as React from "react";
import type { SalesPoint } from "@/lib/api/types";
import { formatMoney } from "@/lib/utils";

export function SalesChart({ data, currency }: { data: SalesPoint[]; currency: string }) {
  const [hover, setHover] = React.useState<number | null>(null);
  if (data.length < 2) return null;
  const w = 720;
  const h = 220;
  const padX = 8;
  const padY = 16;
  const max = Math.max(...data.map((d) => d.revenue)) * 1.1 || 1;
  const stepX = (w - padX * 2) / (data.length - 1);

  const pts = data.map((d, i) => ({
    x: padX + i * stepX,
    y: h - padY - (d.revenue / max) * (h - padY * 2),
    d,
  }));

  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const area = `${line} L${pts[pts.length - 1].x},${h - padY} L${pts[0].x},${h - padY} Z`;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full"
        preserveAspectRatio="none"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--brand))" stopOpacity="0.22" />
            <stop offset="100%" stopColor="hsl(var(--brand))" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((g) => (
          <line
            key={g}
            x1={padX}
            x2={w - padX}
            y1={padY + g * (h - padY * 2)}
            y2={padY + g * (h - padY * 2)}
            stroke="hsl(var(--border))"
            strokeWidth={1}
            strokeDasharray="3 4"
          />
        ))}
        <path d={area} fill="url(#salesFill)" />
        <path d={line} fill="none" stroke="hsl(var(--brand))" strokeWidth={2.25} strokeLinejoin="round" />
        {hover !== null && (
          <line
            x1={pts[hover].x}
            x2={pts[hover].x}
            y1={padY}
            y2={h - padY}
            stroke="hsl(var(--brand))"
            strokeWidth={1}
            strokeOpacity={0.4}
          />
        )}
        {pts.map((p, i) => (
          <g key={i}>
            {hover === i && <circle cx={p.x} cy={p.y} r={4} fill="hsl(var(--brand))" />}
            <rect
              x={p.x - stepX / 2}
              y={0}
              width={stepX}
              height={h}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          </g>
        ))}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs shadow-md"
          style={{ left: `${(pts[hover].x / w) * 100}%`, top: 0 }}
        >
          <div className="text-muted-fg">{pts[hover].d.date}</div>
          <div className="tnum font-semibold">{formatMoney(pts[hover].d.revenue, currency)}</div>
          <div className="tnum text-muted-fg">{pts[hover].d.transactions} sales</div>
        </div>
      )}
    </div>
  );
}
