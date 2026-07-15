"use client";

import * as React from "react";
import {
  BarChart3,
  Boxes,
  TrendingUp,
  Users,
  Lock,
} from "lucide-react";
import { useActiveBusiness, useCurrentUser } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { SalesReportSection } from "@/components/reports/sales-report";
import { InventoryReportSection } from "@/components/reports/inventory-report";
import { ProfitReportSection } from "@/components/reports/profit-report";
import { CashierReportSection } from "@/components/reports/cashier-report";

const TABS = [
  { id: "sales", label: "Sales", icon: BarChart3, ownerOnly: false },
  { id: "inventory", label: "Inventory", icon: Boxes, ownerOnly: false },
  { id: "profit", label: "Profit", icon: TrendingUp, ownerOnly: true },
  { id: "cashier", label: "Cashier performance", icon: Users, ownerOnly: false },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function ReportsPage() {
  const { business } = useActiveBusiness();
  const businessId = business?.id;
  const currency = business?.currency ?? "USD";
  const { data: user } = useCurrentUser();
  const isOwner = user?.role === "OWNER";

  const [tab, setTab] = React.useState<TabId>("sales");

  // If a non-owner somehow lands on the profit tab, redirect to sales.
  const activeTab = tab === "profit" && !isOwner ? "sales" : tab;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="text-sm text-muted-fg">
          {business ? `Analytics for ${business.name}` : "Loading…"}
        </p>
      </div>

      <div className="flex items-center gap-4 overflow-x-auto border-b border-border">
        {TABS.map((t) => {
          const locked = t.ownerOnly && !isOwner;
          return (
            <button
              key={t.id}
              onClick={() => !locked && setTab(t.id)}
              disabled={locked}
              className={cn(
                "flex shrink-0 items-center gap-1.5 border-b-2 px-1 pb-2 text-sm font-medium transition-colors",
                activeTab === t.id
                  ? "border-brand text-brand"
                  : locked
                  ? "border-transparent text-muted-fg/50 cursor-not-allowed"
                  : "border-transparent text-muted-fg hover:text-fg"
              )}
            >
              <t.icon className="size-4" />
              {t.label}
              {locked && <Lock className="size-3" />}
            </button>
          );
        })}
      </div>

      {businessId && (
        <>
          {activeTab === "sales" && <SalesReportSection businessId={businessId} currency={currency} />}
          {activeTab === "inventory" && <InventoryReportSection businessId={businessId} currency={currency} />}
          {activeTab === "profit" && <ProfitReportSection businessId={businessId} currency={currency} />}
          {activeTab === "cashier" && <CashierReportSection businessId={businessId} currency={currency} />}
        </>
      )}
    </div>
  );
}
