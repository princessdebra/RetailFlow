"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ScanLine, PackageX } from "lucide-react";
import { catalogApi } from "@/lib/api/catalog";
import { inventoryApi } from "@/lib/api/inventory";
import { useCart } from "@/lib/store/cart";
import { cn, formatMoney } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { ProductIcon } from "@/components/ui/product-icon";

export function ProductGrid({ businessId, currency }: { businessId: string; currency: string }) {
  const [query, setQuery] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const addProduct = useCart((s) => s.addProduct);
  const [flash, setFlash] = React.useState<{ id: string; ok: boolean } | null>(null);

  // Barcode-scanner-first: the search box stays focused so a hardware
  // scanner (which just types + Enter) always lands here.
  React.useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const productsQuery = useQuery({
    queryKey: ["products", businessId],
    queryFn: () => catalogApi.listProducts(businessId),
  });
  const stockQuery = useQuery({
    queryKey: ["stock-levels", businessId],
    queryFn: () => inventoryApi.listStockLevels(businessId),
  });

  const stockById = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const s of stockQuery.data ?? []) map.set(s.product.id, s.onHand);
    return map;
  }, [stockQuery.data]);

  const active = (productsQuery.data ?? []).filter((p) => p.status === "active");
  const filtered = query.trim()
    ? active.filter(
        (p) =>
          p.name.toLowerCase().includes(query.toLowerCase()) ||
          p.sku.toLowerCase().includes(query.toLowerCase()) ||
          p.barcode === query.trim()
      )
    : active;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    // Exact barcode match → scanner flow: add immediately and clear for the next scan.
    const exact = active.find((p) => p.barcode === query.trim());
    if (exact) {
      tryAdd(exact.id, exact.name, exact.sku, exact.sellingPrice);
      setQuery("");
      return;
    }
    // Otherwise leave the query as a name/SKU filter on the grid.
  }

  function tryAdd(id: string, name: string, sku: string, price: number) {
    const stock = stockById.get(id) ?? 0;
    if (stock <= 0) {
      setFlash({ id, ok: false });
      setTimeout(() => setFlash(null), 700);
      return;
    }
    const currentInCart = useCart.getState().lines.find((l) => l.productId === id)?.quantity ?? 0;
    if (currentInCart >= stock) {
      setFlash({ id, ok: false });
      setTimeout(() => setFlash(null), 700);
      return;
    }
    addProduct({ productId: id, name, sku, unitPrice: price }, stock);
    setFlash({ id, ok: true });
    setTimeout(() => setFlash(null), 400);
  }

  return (
    <div className="flex h-full flex-col">
      <form onSubmit={handleSubmit} className="mb-3 shrink-0">
        <div className="relative">
          <ScanLine className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-fg" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Scan a barcode or search by name / SKU…"
            className="h-11 pl-9 text-base"
            autoComplete="off"
          />
        </div>
      </form>

      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        {productsQuery.isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square w-full rounded-lg" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={query ? Search : PackageX}
            title={query ? "No matching products" : "No products in this catalog yet"}
            description={query ? "Try a different name, SKU, or barcode." : "Add products to start ringing up sales."}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((p) => {
              const stock = stockById.get(p.id) ?? 0;
              const out = stock <= 0;
              const isFlashing = flash?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={out}
                  onClick={() => tryAdd(p.id, p.name, p.sku, p.sellingPrice)}
                  className={cn(
                    "group relative flex flex-col items-start gap-1.5 rounded-lg border border-border bg-surface p-3 text-left transition-all",
                    "min-h-[44px] active:scale-[0.97]",
                    out
                      ? "cursor-not-allowed opacity-50"
                      : "hover:border-brand hover:shadow-md",
                    isFlashing && flash?.ok && "ring-2 ring-success",
                    isFlashing && !flash?.ok && "ring-2 ring-danger"
                  )}
                >
                  <div className="grid aspect-square w-full place-items-center rounded-md bg-surface-2 text-brand">
                    <ProductIcon icon={p.icon} className="size-7" />
                  </div>
                  <p className="line-clamp-2 w-full text-sm font-medium leading-tight">{p.name}</p>
                  <div className="flex w-full items-center justify-between">
                    <span className="tnum text-sm font-semibold text-brand">
                      {formatMoney(p.sellingPrice, currency)}
                    </span>
                    <span className={cn("tnum text-xs", out ? "text-danger" : "text-muted-fg")}>
                      {out ? "Out" : stock}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
