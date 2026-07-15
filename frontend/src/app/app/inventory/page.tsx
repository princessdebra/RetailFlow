"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, PackagePlus, ClipboardEdit, History, Boxes } from "lucide-react";
import { inventoryApi, type StockLevel } from "@/lib/api/inventory";
import { useActiveBusiness } from "@/lib/hooks";
import { categoryPath } from "@/lib/category-tree";
import { catalogApi } from "@/lib/api/catalog";
import { cn, timeAgo } from "@/lib/utils";
import { Card, Badge, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { ProductIcon } from "@/components/ui/product-icon";
import { ReceiveStockForm } from "@/components/inventory/receive-stock-form";
import { AdjustStockForm } from "@/components/inventory/adjust-stock-form";
import { StockHistory } from "@/components/inventory/stock-history";

type StockFilter = "all" | "low" | "out";
type DrawerState =
  | { kind: "none" }
  | { kind: "receive"; productId?: string }
  | { kind: "adjust"; productId?: string }
  | { kind: "history"; productId: string; productName: string };

export default function InventoryPage() {
  const { business } = useActiveBusiness();
  const businessId = business?.id;

  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<StockFilter>("all");
  const [drawer, setDrawer] = React.useState<DrawerState>({ kind: "none" });

  const { data: categories } = useQuery({
    queryKey: ["categories", businessId],
    queryFn: () => catalogApi.listCategories(businessId!),
    enabled: !!businessId,
  });

  const stockQuery = useQuery({
    queryKey: ["stock-levels", businessId],
    queryFn: () => inventoryApi.listStockLevels(businessId!),
    enabled: !!businessId,
  });

  const all = stockQuery.data ?? [];
  const lowCount = all.filter((s) => s.onHand > 0 && s.onHand <= s.product.reorderLevel).length;
  const outCount = all.filter((s) => s.onHand === 0).length;

  const filtered = React.useMemo(() => {
    return all.filter((s) => {
      if (filter === "low" && !(s.onHand > 0 && s.onHand <= s.product.reorderLevel)) return false;
      if (filter === "out" && s.onHand !== 0) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        if (!s.product.name.toLowerCase().includes(q) && !s.product.sku.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [all, filter, query]);

  function closeDrawer() {
    setDrawer({ kind: "none" });
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
          <p className="text-sm text-muted-fg">
            {business ? `Stock on hand for ${business.name}` : "Loading…"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setDrawer({ kind: "adjust" })}>
            <ClipboardEdit className="size-4" /> Adjust stock
          </Button>
          <Button onClick={() => setDrawer({ kind: "receive" })}>
            <PackagePlus className="size-4" /> Receive stock
          </Button>
        </div>
      </div>

      {/* quick filter chips driven by the same derived counts shown in the table */}
      <div className="flex flex-wrap gap-2">
        <FilterChip label="All products" count={all.length} active={filter === "all"} onClick={() => setFilter("all")} />
        <FilterChip label="Low stock" count={lowCount} tone="warning" active={filter === "low"} onClick={() => setFilter("low")} />
        <FilterChip label="Out of stock" count={outCount} tone="danger" active={filter === "out"} onClick={() => setFilter("out")} />
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-fg" />
        <Input
          placeholder="Search name or SKU…"
          className="pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <Card className="overflow-hidden">
        {stockQuery.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : stockQuery.isError ? (
          <ErrorState onRetry={() => stockQuery.refetch()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title={all.length === 0 ? "No stock yet" : "Nothing matches this view"}
            description={
              all.length === 0
                ? "Receive your first stock to start tracking levels here."
                : "Try a different search or filter."
            }
            action={
              all.length === 0 ? (
                <Button size="sm" onClick={() => setDrawer({ kind: "receive" })}>
                  <PackagePlus className="size-4" /> Receive stock
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-caption uppercase text-muted-fg">
                  <th className="px-4 py-2.5 font-semibold">Product</th>
                  <th className="px-2 py-2.5 font-semibold">Category</th>
                  <th className="px-2 py-2.5 text-right font-semibold">On hand</th>
                  <th className="px-2 py-2.5 text-right font-semibold">Reorder at</th>
                  <th className="px-2 py-2.5 font-semibold">Last movement</th>
                  <th className="px-2 py-2.5 font-semibold">Status</th>
                  <th className="w-px px-2 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <StockRow
                    key={s.product.id}
                    stock={s}
                    categoryLabel={categoryPath(categories ?? [], s.product.categoryId)}
                    onReceive={() => setDrawer({ kind: "receive", productId: s.product.id })}
                    onAdjust={() => setDrawer({ kind: "adjust", productId: s.product.id })}
                    onHistory={() => setDrawer({ kind: "history", productId: s.product.id, productName: s.product.name })}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Drawer open={drawer.kind !== "none"} onOpenChange={(open) => !open && closeDrawer()}>
        {drawer.kind === "receive" && (
          <DrawerContent title="Receive stock" description="Log a delivery from a supplier.">
            {businessId && (
              <ReceiveStockForm businessId={businessId} defaultProductId={drawer.productId} onSaved={closeDrawer} />
            )}
          </DrawerContent>
        )}
        {drawer.kind === "adjust" && (
          <DrawerContent title="Adjust stock" description="Correct a count, or record loss, damage, or expiry.">
            {businessId && (
              <AdjustStockForm businessId={businessId} defaultProductId={drawer.productId} onSaved={closeDrawer} />
            )}
          </DrawerContent>
        )}
        {drawer.kind === "history" && (
          <DrawerContent title="Stock history" description={drawer.productName}>
            {businessId && <StockHistory businessId={businessId} productId={drawer.productId} />}
          </DrawerContent>
        )}
      </Drawer>
    </div>
  );
}

function FilterChip({
  label,
  count,
  active,
  onClick,
  tone,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  tone?: "warning" | "danger";
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
        active
          ? "border-brand bg-brand-subtle text-brand"
          : "border-border text-muted-fg hover:bg-surface-2"
      )}
    >
      {label}
      <span
        className={cn(
          "tnum rounded-full px-1.5 py-0.5 text-xs",
          active
            ? "bg-brand/15"
            : tone === "warning"
            ? "bg-warning-subtle text-warning"
            : tone === "danger"
            ? "bg-danger-subtle text-danger"
            : "bg-surface-2"
        )}
      >
        {count}
      </span>
    </button>
  );
}

function StockRow({
  stock,
  categoryLabel,
  onReceive,
  onAdjust,
  onHistory,
}: {
  stock: StockLevel;
  categoryLabel: string;
  onReceive: () => void;
  onAdjust: () => void;
  onHistory: () => void;
}) {
  const { product, onHand, lastMovement } = stock;
  const out = onHand === 0;
  const low = !out && onHand <= product.reorderLevel;
  const tone = out ? "danger" : low ? "warning" : "success";
  const label = out ? "Out of stock" : low ? "Low stock" : "In stock";

  return (
    <tr className="border-b border-border/60 last:border-0 hover:bg-surface-2/60">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-2 text-muted-fg">
            <ProductIcon icon={product.icon} />
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium">{product.name}</p>
            <p className="truncate text-xs text-muted-fg">{product.sku}</p>
          </div>
        </div>
      </td>
      <td className="px-2 py-3 text-muted-fg">{categoryLabel}</td>
      <td className="px-2 py-3 text-right tnum font-semibold">{onHand}</td>
      <td className="px-2 py-3 text-right tnum text-muted-fg">{product.reorderLevel}</td>
      <td className="px-2 py-3 text-muted-fg">
        {lastMovement ? `${timeAgo(lastMovement)} ago` : "—"}
      </td>
      <td className="px-2 py-3">
        <Badge tone={tone}>{label}</Badge>
      </td>
      <td className="px-2 py-3 text-right">
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" className="size-8" onClick={onHistory} aria-label="Stock history">
            <History className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" className="size-8" onClick={onAdjust} aria-label="Adjust">
            <ClipboardEdit className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" className="size-8" onClick={onReceive} aria-label="Receive">
            <PackagePlus className="size-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
}
