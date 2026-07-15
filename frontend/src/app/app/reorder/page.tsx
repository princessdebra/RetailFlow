"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PackageCheck, Sparkles, ShoppingCart } from "lucide-react";
import { reorderApi, type ReorderSuggestion } from "@/lib/api/reorder";
import { useActiveBusiness } from "@/lib/hooks";
import { cn, formatMoney } from "@/lib/utils";
import { Card, Badge, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { ProductIcon } from "@/components/ui/product-icon";
import { CreatePoForm, type ReorderLineInput } from "@/components/reorder/create-po-form";

export default function ReorderPage() {
  const { business } = useActiveBusiness();
  const businessId = business?.id;
  const currency = business?.currency ?? "USD";

  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [qtyOverride, setQtyOverride] = React.useState<Record<string, number>>({});
  const [poOpen, setPoOpen] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const query = useQuery({
    queryKey: ["reorder", businessId],
    queryFn: () => reorderApi.list(businessId!),
    enabled: !!businessId,
  });
  const suggestions = query.data ?? [];

  const qtyFor = React.useCallback(
    (s: ReorderSuggestion) => qtyOverride[s.productId] ?? s.suggestedQty,
    [qtyOverride]
  );

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  function selectAll() {
    setSelected(new Set(suggestions.map((s) => s.productId)));
  }
  function clearSelection() {
    setSelected(new Set());
  }

  const selectedItems: ReorderLineInput[] = suggestions
    .filter((s) => selected.has(s.productId))
    .map((s) => ({ productId: s.productId, name: s.name, sku: s.sku, quantity: qtyFor(s), costPrice: s.costPrice }));

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Sparkles className="size-5 text-brand" /> Reorder
          </h1>
          <p className="text-sm text-muted-fg">
            What to restock, based on how fast each product is actually selling.
          </p>
        </div>
        {suggestions.length > 0 && (
          <Button variant="outline" onClick={selected.size === suggestions.length ? clearSelection : selectAll}>
            {selected.size === suggestions.length ? "Clear selection" : "Select all"}
          </Button>
        )}
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-md bg-success-subtle px-3 py-2 text-sm text-success">
          <span className="flex items-center gap-2">
            <PackageCheck className="size-4" /> {notice}
          </span>
          <Link href="/app/suppliers" className="font-medium underline">
            View in Suppliers
          </Link>
        </div>
      )}

      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : query.isError ? (
          <ErrorState onRetry={() => query.refetch()} />
        ) : suggestions.length === 0 ? (
          <EmptyState
            icon={PackageCheck}
            title="You're fully stocked"
            description="Nothing is running low based on current sales pace. Check back as you sell more."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-caption uppercase text-muted-fg">
                  <th className="w-px px-4 py-2.5" />
                  <th className="px-2 py-2.5 font-semibold">Product</th>
                  <th className="px-2 py-2.5 text-right font-semibold">On hand</th>
                  <th className="px-2 py-2.5 font-semibold">Selling pace</th>
                  <th className="px-2 py-2.5 font-semibold">Cover</th>
                  <th className="px-2 py-2.5 text-right font-semibold">Reorder</th>
                </tr>
              </thead>
              <tbody>
                {suggestions.map((s) => (
                  <ReorderRow
                    key={s.productId}
                    s={s}
                    currency={currency}
                    checked={selected.has(s.productId)}
                    qty={qtyFor(s)}
                    onToggle={() => toggle(s.productId)}
                    onQty={(q) => setQtyOverride((o) => ({ ...o, [s.productId]: q }))}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Sticky action bar — appears once something is selected. */}
      {selectedItems.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 px-5 py-3 backdrop-blur lg:pl-[calc(16rem+1.25rem)]">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <span className="text-sm text-muted-fg">
              {selectedItems.length} item{selectedItems.length !== 1 ? "s" : ""} ·{" "}
              {selectedItems.reduce((n, i) => n + i.quantity, 0)} units selected
            </span>
            <Button onClick={() => setPoOpen(true)}>
              <ShoppingCart className="size-4" /> Create purchase order
            </Button>
          </div>
        </div>
      )}

      <Drawer open={poOpen} onOpenChange={setPoOpen}>
        {poOpen && businessId && (
          <DrawerContent title="Create purchase order" description="Pick a supplier — the items are pre-filled.">
            <CreatePoForm
              businessId={businessId}
              currency={currency}
              items={selectedItems}
              onCreated={(supplierName) => {
                setPoOpen(false);
                clearSelection();
                setNotice(`Draft purchase order created for ${supplierName}.`);
              }}
            />
          </DrawerContent>
        )}
      </Drawer>
    </div>
  );
}

const URGENCY: Record<ReorderSuggestion["urgency"], { tone: "danger" | "warning" | "neutral"; label: string }> = {
  out: { tone: "danger", label: "Out of stock" },
  critical: { tone: "danger", label: "Critical" },
  low: { tone: "warning", label: "Running low" },
};

function ReorderRow({
  s,
  currency,
  checked,
  qty,
  onToggle,
  onQty,
}: {
  s: ReorderSuggestion;
  currency: string;
  checked: boolean;
  qty: number;
  onToggle: () => void;
  onQty: (q: number) => void;
}) {
  const u = URGENCY[s.urgency];
  const cover =
    s.urgency === "out"
      ? "—"
      : s.daysOfCover === null
      ? "No recent sales"
      : `≈ ${s.daysOfCover} day${s.daysOfCover === 1 ? "" : "s"} left`;

  return (
    <tr className={cn("border-b border-border/60 last:border-0 hover:bg-surface-2/60", checked && "bg-brand-subtle/40")}>
      <td className="px-4 py-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="size-4 cursor-pointer accent-current text-brand"
          aria-label={`Select ${s.name}`}
        />
      </td>
      <td className="px-2 py-3">
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-2 text-muted-fg"><ProductIcon icon={s.icon} /></div>
          <div className="min-w-0">
            <p className="truncate font-medium">{s.name}</p>
            <p className="truncate text-xs text-muted-fg">{s.sku}</p>
          </div>
        </div>
      </td>
      <td className="px-2 py-3 text-right">
        <span className="tnum font-semibold">{s.onHand}</span>
        <Badge tone={u.tone} className="ml-2">
          {u.label}
        </Badge>
      </td>
      <td className="px-2 py-3 text-muted-fg tnum">{s.dailyVelocity > 0 ? `≈ ${s.dailyVelocity}/day` : "—"}</td>
      <td className="px-2 py-3 text-muted-fg">{cover}</td>
      <td className="px-2 py-3">
        <div className="flex items-center justify-end gap-2">
          <Input
            type="number"
            min="1"
            value={qty || ""}
            onChange={(e) => onQty(Math.max(1, parseInt(e.target.value) || 0))}
            className="h-9 w-20 text-right"
            aria-label={`Reorder quantity for ${s.name}`}
          />
        </div>
      </td>
    </tr>
  );
}
