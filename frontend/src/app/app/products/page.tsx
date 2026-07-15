"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Plus,
  MoreHorizontal,
  Pencil,
  Archive,
  ArchiveRestore,
  PackageX,
  Loader2,
} from "lucide-react";
import { catalogApi } from "@/lib/api/catalog";
import { inventoryApi } from "@/lib/api/inventory";
import { useActiveBusiness } from "@/lib/hooks";
import { categoryPath } from "@/lib/category-tree";
import { cn, formatMoney } from "@/lib/utils";
import type { Product } from "@/lib/api/catalog-types";
import { Card, Badge, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { ProductIcon } from "@/components/ui/product-icon";
import { CategoryTreePanel } from "@/components/products/category-tree-panel";
import { ProductForm } from "@/components/products/product-form";

type Selection = "all" | "uncategorized" | string;
type StatusFilter = "active" | "archived";

export default function ProductsPage() {
  const { business } = useActiveBusiness();
  const businessId = business?.id;
  const qc = useQueryClient();

  const [selection, setSelection] = React.useState<Selection>("all");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("active");
  const [query, setQuery] = React.useState("");
  const [drawer, setDrawer] = React.useState<{ open: boolean; product?: Product }>({ open: false });

  const { data: categories } = useQuery({
    queryKey: ["categories", businessId],
    queryFn: () => catalogApi.listCategories(businessId!),
    enabled: !!businessId,
  });

  const productsQuery = useQuery({
    queryKey: ["products", businessId],
    queryFn: () => catalogApi.listProducts(businessId!),
    enabled: !!businessId,
  });

  // Stock truth lives in the inventory ledger (Module 5) — Products only
  // displays it, never owns it, so the two screens can't disagree.
  const stockQuery = useQuery({
    queryKey: ["stock-levels", businessId],
    queryFn: () => inventoryApi.listStockLevels(businessId!),
    enabled: !!businessId,
  });
  const onHandById = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const s of stockQuery.data ?? []) map.set(s.product.id, s.onHand);
    return map;
  }, [stockQuery.data]);

  const archiveMut = useMutation({
    mutationFn: (id: string) => catalogApi.archiveProduct(businessId!, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products", businessId] }),
  });
  const restoreMut = useMutation({
    mutationFn: (id: string) => catalogApi.restoreProduct(businessId!, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products", businessId] }),
  });

  const all = productsQuery.data ?? [];

  // Category counts reflect active products only (the count shown in the nav).
  const counts = React.useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of all) {
      if (p.status !== "active") continue;
      const key = p.categoryId ?? "uncategorized";
      c[key] = (c[key] ?? 0) + 1;
    }
    return c;
  }, [all]);

  const filtered = React.useMemo(() => {
    return all.filter((p) => {
      if (p.status !== statusFilter) return false;
      if (selection === "uncategorized" && p.categoryId !== null) return false;
      if (selection !== "all" && selection !== "uncategorized" && p.categoryId !== selection) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [all, statusFilter, selection, query]);

  const currency = business?.currency ?? "USD";

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="text-sm text-muted-fg">
            {business ? `Catalog for ${business.name}` : "Loading…"}
          </p>
        </div>
        <Button onClick={() => setDrawer({ open: true })}>
          <Plus className="size-4" /> Add product
        </Button>
      </div>

      <div className="flex flex-col gap-5 lg:flex-row">
        <CategoryTreePanel
          businessId={businessId ?? ""}
          selected={selection}
          onSelect={setSelection}
          productCounts={counts}
        />

        <div className="min-w-0 flex-1 space-y-3">
          {/* toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-fg" />
              <Input
                placeholder="Search name or SKU…"
                className="pl-9"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="ml-auto flex rounded-md border border-border p-0.5">
              {(["active", "archived"] as StatusFilter[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={cn(
                    "rounded-[5px] px-3 py-1.5 text-sm font-medium capitalize transition-colors",
                    statusFilter === s ? "bg-brand text-brand-fg" : "text-muted-fg hover:text-fg"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <Card className="overflow-hidden">
            {productsQuery.isLoading ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : productsQuery.isError ? (
              <ErrorState onRetry={() => productsQuery.refetch()} />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={PackageX}
                title={statusFilter === "archived" ? "No archived products" : "No products here yet"}
                description={
                  statusFilter === "archived"
                    ? "Products you archive will show up here."
                    : query
                    ? "Nothing matches your search in this category."
                    : "Add your first product to get the catalog started."
                }
                action={
                  statusFilter === "active" && !query ? (
                    <Button size="sm" onClick={() => setDrawer({ open: true })}>
                      <Plus className="size-4" /> Add product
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
                      <th className="px-2 py-2.5 text-right font-semibold">Cost</th>
                      <th className="px-2 py-2.5 text-right font-semibold">Price</th>
                      <th className="px-2 py-2.5 text-right font-semibold">Stock</th>
                      <th className="w-10 px-2 py-2.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((p) => (
                      <ProductRow
                        key={p.id}
                        product={p}
                        onHand={onHandById.get(p.id) ?? 0}
                        categoryLabel={categoryPath(categories ?? [], p.categoryId)}
                        currency={currency}
                        onEdit={() => setDrawer({ open: true, product: p })}
                        onArchive={() => archiveMut.mutate(p.id)}
                        onRestore={() => restoreMut.mutate(p.id)}
                        busy={archiveMut.isPending || restoreMut.isPending}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>

      <Drawer open={drawer.open} onOpenChange={(open) => setDrawer((d) => ({ ...d, open }))}>
        <DrawerContent
          title={drawer.product ? "Edit product" : "Add product"}
          description={
            drawer.product
              ? `SKU ${drawer.product.sku}`
              : "Fields adapt to what this business tracks."
          }
        >
          {businessId && (
            <ProductForm
              businessId={businessId}
              product={drawer.product}
              defaultCategoryId={selection === "all" || selection === "uncategorized" ? null : selection}
              onSaved={() => setDrawer({ open: false })}
            />
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function ProductRow({
  product,
  onHand,
  categoryLabel,
  currency,
  onEdit,
  onArchive,
  onRestore,
  busy,
}: {
  product: Product;
  onHand: number;
  categoryLabel: string;
  currency: string;
  onEdit: () => void;
  onArchive: () => void;
  onRestore: () => void;
  busy: boolean;
}) {
  const stockTone = onHand === 0 ? "danger" : onHand <= product.reorderLevel ? "warning" : "success";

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
      <td className="px-2 py-3 text-right tnum">{formatMoney(product.costPrice, currency)}</td>
      <td className="px-2 py-3 text-right tnum font-medium">{formatMoney(product.sellingPrice, currency)}</td>
      <td className="px-2 py-3 text-right">
        <Badge tone={stockTone}>
          <span className="tnum">{onHand}</span>
        </Badge>
      </td>
      <td className="px-2 py-3 text-right">
        <DropdownMenu>
          <DropdownMenuTrigger
            className="grid size-8 place-items-center rounded-md text-muted-fg transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-50"
            aria-label="Row actions"
            disabled={busy}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onEdit}>
              <Pencil className="size-4" /> Edit
            </DropdownMenuItem>
            {product.status === "active" ? (
              <DropdownMenuItem onSelect={onArchive} className="text-danger focus:bg-danger-subtle">
                <Archive className="size-4" /> Archive
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onSelect={onRestore}>
                <ArchiveRestore className="size-4" /> Restore
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}
