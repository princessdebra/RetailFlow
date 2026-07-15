"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Plus,
  Pencil,
  Truck,
  FileText,
  MoreHorizontal,
  Phone,
  Mail,
  User,
  Eye,
} from "lucide-react";
import { supplierApi, purchaseOrderApi } from "@/lib/api/suppliers";
import type { Supplier, PurchaseOrder } from "@/lib/api/supplier-types";
import { PO_STATUS_LABEL, PO_STATUS_TONE } from "@/lib/api/supplier-types";
import { useActiveBusiness } from "@/lib/hooks";
import { cn, formatMoney, timeAgo } from "@/lib/utils";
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
import { SupplierForm } from "@/components/suppliers/supplier-form";
import { POForm } from "@/components/suppliers/po-form";
import { PODetail } from "@/components/suppliers/po-detail";

type Tab = "suppliers" | "orders";
type DrawerState =
  | { kind: "none" }
  | { kind: "supplier-form"; supplier?: Supplier }
  | { kind: "po-form" }
  | { kind: "po-detail"; po: PurchaseOrder };

export default function SuppliersPage() {
  const { business } = useActiveBusiness();
  const businessId = business?.id;
  const currency = business?.currency ?? "USD";

  const [tab, setTab] = React.useState<Tab>("suppliers");
  const [query, setQuery] = React.useState("");
  const [drawer, setDrawer] = React.useState<DrawerState>({ kind: "none" });

  const suppliersQuery = useQuery({
    queryKey: ["suppliers", businessId],
    queryFn: () => supplierApi.list(businessId!),
    enabled: !!businessId,
  });
  const posQuery = useQuery({
    queryKey: ["purchase-orders", businessId],
    queryFn: () => purchaseOrderApi.list(businessId!),
    enabled: !!businessId,
  });

  const suppliersList = suppliersQuery.data ?? [];
  const posList = posQuery.data ?? [];

  const filteredSuppliers = React.useMemo(() => {
    if (!query.trim()) return suppliersList;
    const q = query.toLowerCase();
    return suppliersList.filter(
      (s) => s.name.toLowerCase().includes(q) || s.contactName?.toLowerCase().includes(q)
    );
  }, [suppliersList, query]);

  const filteredPOs = React.useMemo(() => {
    if (!query.trim()) return posList;
    const q = query.toLowerCase();
    return posList.filter(
      (p) =>
        p.supplierName.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
    );
  }, [posList, query]);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Suppliers & Purchasing</h1>
          <p className="text-sm text-muted-fg">
            {business ? `${suppliersList.length} supplier${suppliersList.length !== 1 ? "s" : ""}, ${posList.length} purchase order${posList.length !== 1 ? "s" : ""}` : "Loading…"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setDrawer({ kind: "supplier-form" })}>
            <Plus className="size-4" /> Supplier
          </Button>
          <Button onClick={() => setDrawer({ kind: "po-form" })}>
            <Plus className="size-4" /> Purchase order
          </Button>
        </div>
      </div>

      {/* tabs */}
      <div className="flex items-center gap-4 border-b border-border">
        <TabButton active={tab === "suppliers"} onClick={() => { setTab("suppliers"); setQuery(""); }}>
          <Truck className="size-4" /> Suppliers
          <span className="tnum text-muted-fg">({suppliersList.length})</span>
        </TabButton>
        <TabButton active={tab === "orders"} onClick={() => { setTab("orders"); setQuery(""); }}>
          <FileText className="size-4" /> Purchase orders
          <span className="tnum text-muted-fg">({posList.length})</span>
        </TabButton>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-fg" />
        <Input
          placeholder={tab === "suppliers" ? "Search suppliers…" : "Search POs…"}
          className="pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {tab === "suppliers" ? (
        <SupplierTable
          data={filteredSuppliers}
          isLoading={suppliersQuery.isLoading}
          isError={suppliersQuery.isError}
          onRetry={() => suppliersQuery.refetch()}
          onEdit={(s) => setDrawer({ kind: "supplier-form", supplier: s })}
          onAdd={() => setDrawer({ kind: "supplier-form" })}
          hasQuery={!!query}
        />
      ) : (
        <POTable
          data={filteredPOs}
          isLoading={posQuery.isLoading}
          isError={posQuery.isError}
          currency={currency}
          onRetry={() => posQuery.refetch()}
          onView={(po) => setDrawer({ kind: "po-detail", po })}
          onAdd={() => setDrawer({ kind: "po-form" })}
          hasQuery={!!query}
        />
      )}

      <Drawer open={drawer.kind !== "none"} onOpenChange={(open) => !open && setDrawer({ kind: "none" })}>
        {drawer.kind === "supplier-form" && businessId && (
          <DrawerContent
            title={drawer.supplier ? "Edit supplier" : "Add supplier"}
            description={drawer.supplier?.name}
          >
            <SupplierForm
              businessId={businessId}
              supplier={drawer.supplier}
              onSaved={() => setDrawer({ kind: "none" })}
            />
          </DrawerContent>
        )}
        {drawer.kind === "po-form" && businessId && (
          <DrawerContent title="New purchase order" description="Creates a draft PO you can send when ready.">
            <POForm
              businessId={businessId}
              onSaved={() => setDrawer({ kind: "none" })}
            />
          </DrawerContent>
        )}
        {drawer.kind === "po-detail" && businessId && (
          <DrawerContent title={`PO ${drawer.po.id}`} description={drawer.po.supplierName}>
            <PODetail
              businessId={businessId}
              po={drawer.po}
              currency={currency}
              onDone={() => setDrawer({ kind: "none" })}
            />
          </DrawerContent>
        )}
      </Drawer>
    </div>
  );
}

/* ---- sub-components ---- */

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 border-b-2 px-1 pb-2 text-sm font-medium transition-colors",
        active ? "border-brand text-brand" : "border-transparent text-muted-fg hover:text-fg"
      )}
    >
      {children}
    </button>
  );
}

function SupplierTable({
  data,
  isLoading,
  isError,
  onRetry,
  onEdit,
  onAdd,
  hasQuery,
}: {
  data: Supplier[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onEdit: (s: Supplier) => void;
  onAdd: () => void;
  hasQuery: boolean;
}) {
  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <Card><ErrorState onRetry={onRetry} /></Card>;
  if (data.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Truck}
          title={hasQuery ? "No matching suppliers" : "No suppliers yet"}
          description={hasQuery ? "Try different search terms." : "Add a supplier to start creating purchase orders."}
          action={!hasQuery ? <Button size="sm" onClick={onAdd}><Plus className="size-4" /> Add supplier</Button> : undefined}
        />
      </Card>
    );
  }
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-caption uppercase text-muted-fg">
              <th className="px-4 py-2.5 font-semibold">Supplier</th>
              <th className="px-2 py-2.5 font-semibold">Contact</th>
              <th className="w-10 px-2 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {data.map((s) => (
              <tr key={s.id} className="border-b border-border/60 last:border-0 hover:bg-surface-2/60">
                <td className="px-4 py-3">
                  <p className="font-medium">{s.name}</p>
                  {s.contactName && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-fg">
                      <User className="size-3" /> {s.contactName}
                    </p>
                  )}
                </td>
                <td className="px-2 py-3">
                  {s.phone && (
                    <p className="flex items-center gap-1 text-muted-fg"><Phone className="size-3" /> {s.phone}</p>
                  )}
                  {s.email && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-fg"><Mail className="size-3" /> {s.email}</p>
                  )}
                  {!s.phone && !s.email && <span className="text-xs text-muted-fg">—</span>}
                </td>
                <td className="px-2 py-3 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger className="grid size-8 place-items-center rounded-md text-muted-fg hover:bg-surface-2 hover:text-fg" aria-label="Supplier actions">
                      <MoreHorizontal className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => onEdit(s)}>
                        <Pencil className="size-4" /> Edit
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function POTable({
  data,
  isLoading,
  isError,
  currency,
  onRetry,
  onView,
  onAdd,
  hasQuery,
}: {
  data: PurchaseOrder[];
  isLoading: boolean;
  isError: boolean;
  currency: string;
  onRetry: () => void;
  onView: (po: PurchaseOrder) => void;
  onAdd: () => void;
  hasQuery: boolean;
}) {
  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <Card><ErrorState onRetry={onRetry} /></Card>;
  if (data.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={FileText}
          title={hasQuery ? "No matching POs" : "No purchase orders yet"}
          description={hasQuery ? "Try different search terms." : "Create a PO to order stock from your suppliers."}
          action={!hasQuery ? <Button size="sm" onClick={onAdd}><Plus className="size-4" /> New PO</Button> : undefined}
        />
      </Card>
    );
  }
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-caption uppercase text-muted-fg">
              <th className="px-4 py-2.5 font-semibold">PO</th>
              <th className="px-2 py-2.5 font-semibold">Supplier</th>
              <th className="px-2 py-2.5 text-right font-semibold">Lines</th>
              <th className="px-2 py-2.5 text-right font-semibold">Total</th>
              <th className="px-2 py-2.5 font-semibold">Status</th>
              <th className="px-2 py-2.5 font-semibold">Updated</th>
              <th className="w-10 px-2 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {data.map((po) => {
              const total = po.lines.reduce((s, l) => s + l.quantity * l.unitCost, 0);
              return (
                <tr key={po.id} className="border-b border-border/60 last:border-0 hover:bg-surface-2/60">
                  <td className="px-4 py-3 font-medium">{po.id}</td>
                  <td className="px-2 py-3 text-muted-fg">{po.supplierName}</td>
                  <td className="px-2 py-3 text-right tnum">{po.lines.length}</td>
                  <td className="px-2 py-3 text-right tnum font-medium">{formatMoney(total, currency)}</td>
                  <td className="px-2 py-3">
                    <Badge tone={PO_STATUS_TONE[po.status]}>{PO_STATUS_LABEL[po.status]}</Badge>
                  </td>
                  <td className="px-2 py-3 text-muted-fg">{timeAgo(po.updatedAt)} ago</td>
                  <td className="px-2 py-3 text-right">
                    <Button variant="ghost" size="icon" className="size-8" onClick={() => onView(po)} aria-label="View PO">
                      <Eye className="size-4" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function LoadingSkeleton() {
  return (
    <Card className="space-y-2 p-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </Card>
  );
}
