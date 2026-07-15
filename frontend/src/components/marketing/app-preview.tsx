"use client";

import * as React from "react";
import { LayoutDashboard, ScanLine, BarChart3, Pill, FlaskConical, Citrus, Hand, Shield, Wrench, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCountUp } from "./use-count-up";

const TABS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "checkout", label: "Checkout", icon: ScanLine },
  { id: "reports", label: "Reports", icon: BarChart3 },
] as const;
type TabId = (typeof TABS)[number]["id"];

/**
 * Note: these are not literal screenshots — this environment can't render
 * and capture the live app. They're built from the same components, CSS
 * variables, and copy as the real screens, so the proportions, colors, and
 * data shape are accurate to the product rather than generic stock UI.
 */
export function AppPreview() {
  const [tab, setTab] = React.useState<TabId>("dashboard");

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex justify-center gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              tab === t.id
                ? "border-brand bg-brand-subtle text-brand"
                : "border-border text-muted-fg hover:bg-surface-2"
            )}
          >
            <t.icon className="size-3.5" /> {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
        {/* fake browser chrome */}
        <div className="flex items-center gap-1.5 border-b border-border bg-surface-2 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-danger/60" />
          <span className="size-2.5 rounded-full bg-warning/60" />
          <span className="size-2.5 rounded-full bg-success/60" />
          <span className="ml-3 truncate rounded-md bg-surface px-2 py-0.5 text-xs text-muted-fg">
            app.retailflow.example/app{tab === "dashboard" ? "" : `/${tab}`}
          </span>
        </div>
        <div className="aspect-[16/9] bg-bg p-4 sm:p-6">
          {tab === "dashboard" && <DashboardMock />}
          {tab === "checkout" && <CheckoutMock />}
          {tab === "reports" && <ReportsMock />}
        </div>
      </div>
    </div>
  );
}

/**
 * A live-feeling ticker: every couple of seconds a fake sale lands and nudges
 * revenue/transactions up. Purely cosmetic (this is a marketing mock, not a
 * real feed) but it's what makes the preview read as "alive" rather than a
 * static screenshot.
 */
function useLiveTicker() {
  const [revenue, setRevenue] = React.useState(4218.5);
  const [transactions, setTransactions] = React.useState(187);
  const [ticker, setTicker] = React.useState<{ id: number; label: string } | null>(null);
  const tickId = React.useRef(0);

  React.useEffect(() => {
    const items = [
      { amount: 12.5, label: "New sale · Paracetamol 500mg" },
      { amount: 34.0, label: "New sale · Nitrile gloves (box)" },
      { amount: 8.5, label: "New sale · Vitamin C 1000mg" },
      { amount: 21.0, label: "New sale · Galvanized screws" },
      { amount: 45.75, label: "New sale · Split tender" },
    ];
    let i = 0;
    const id = setInterval(() => {
      const item = items[i % items.length];
      i += 1;
      setRevenue((r) => r + item.amount);
      setTransactions((t) => t + 1);
      tickId.current += 1;
      setTicker({ id: tickId.current, label: item.label });
    }, 2600);
    return () => clearInterval(id);
  }, []);

  return { revenue, transactions, ticker };
}

function DashboardMock() {
  const { revenue, transactions, ticker } = useLiveTicker();
  const animatedRevenue = useCountUp(revenue);
  const animatedTransactions = useCountUp(transactions);

  const stats = [
    { label: "Revenue today", value: `$${animatedRevenue.toFixed(2)}`, delta: "+12.4%" },
    { label: "Transactions", value: Math.round(animatedTransactions).toString(), delta: "+6.1%" },
    { label: "Low stock items", value: "9", delta: "-18%" },
    { label: "Avg. order value", value: "$22.56", delta: "+3.4%" },
  ];
  const bars = [40, 55, 38, 62, 48, 70, 58, 80, 64, 90, 72, 95];

  return (
    <div className="grid h-full grid-cols-1 gap-3 sm:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="rounded-lg border border-border bg-surface p-3">
          <p className="text-xs text-muted-fg">{s.label}</p>
          <p className="tnum mt-1 text-lg font-bold">{s.value}</p>
          <span className="tnum text-xs text-success">{s.delta}</span>
        </div>
      ))}
      <div className="col-span-full hidden rounded-lg border border-border bg-surface p-4 sm:block">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold">Sales over time</p>
          <span className="flex items-center gap-1.5 text-xs text-muted-fg">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success/60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-success" />
            </span>
            {ticker ? ticker.label : "Live"}
          </span>
        </div>
        <div className="flex h-24 items-end gap-1.5">
          {bars.map((h, i) => (
            <div key={i} className="flex-1 rounded-t bg-brand/70" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function CheckoutMock() {
  const products: LucideIcon[] = [Pill, FlaskConical, Citrus, Hand, Pill, Shield, Wrench, Wrench];
  return (
    <div className="grid h-full grid-cols-3 gap-3 sm:grid-cols-4">
      <div className="col-span-2 grid grid-cols-3 gap-2 sm:col-span-3 sm:grid-cols-4">
        {products.map((Icon, i) => (
          <div key={i} className="flex flex-col items-center gap-1 rounded-lg border border-border bg-surface p-2">
            <div className="grid aspect-square w-full place-items-center rounded-md bg-surface-2 text-brand">
              <Icon className="size-5" />
            </div>
            <span className="tnum text-xs font-semibold text-brand">${(4 + i * 1.5).toFixed(2)}</span>
          </div>
        ))}
      </div>
      <div className="col-span-1 rounded-lg border border-border bg-surface p-3">
        <p className="mb-2 text-xs font-semibold">Current sale</p>
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between"><span className="text-muted-fg">Paracetamol</span><span className="tnum">$5.50</span></div>
          <div className="flex justify-between"><span className="text-muted-fg">Vitamin C</span><span className="tnum">$8.50</span></div>
        </div>
        <div className="mt-3 border-t border-border pt-2">
          <div className="flex justify-between text-sm font-bold">
            <span>Total</span><span className="tnum">$15.22</span>
          </div>
        </div>
        <div className="mt-3 rounded-md bg-brand py-1.5 text-center text-xs font-semibold text-brand-fg">
          Charge $15.22
        </div>
      </div>
    </div>
  );
}

function ReportsMock() {
  const rows = [
    { date: "Jun 20", revenue: "$3,920", tx: 142 },
    { date: "Jun 21", revenue: "$4,540", tx: 168 },
    { date: "Jun 22", revenue: "$3,810", tx: 131 },
    { date: "Jun 23", revenue: "$4,218", tx: 187 },
  ];
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="rounded-lg border border-border bg-surface p-4">
        <p className="mb-3 text-sm font-semibold">Daily revenue</p>
        <div className="flex h-16 items-end gap-2">
          {[55, 70, 48, 80].map((h, i) => (
            <div key={i} className="flex-1 rounded-t bg-brand/70" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border text-left text-muted-fg">
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2 text-right">Revenue</th>
              <th className="px-3 py-2 text-right">Transactions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.date} className="border-b border-border/60 last:border-0">
                <td className="px-3 py-1.5 font-medium">{r.date}</td>
                <td className="tnum px-3 py-1.5 text-right">{r.revenue}</td>
                <td className="tnum px-3 py-1.5 text-right text-muted-fg">{r.tx}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
