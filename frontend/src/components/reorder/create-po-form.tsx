"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, TriangleAlert, Truck } from "lucide-react";
import { supplierApi, purchaseOrderApi } from "@/lib/api/suppliers";
import { ApiError } from "@/lib/api/client";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export interface ReorderLineInput {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  costPrice: number;
}

/**
 * Turns a set of reorder suggestions into a draft purchase order. Products
 * aren't tied to a supplier, so the cashier picks one here — everything else
 * (line items, quantities, unit costs) is pre-filled from the suggestions.
 */
export function CreatePoForm({
  businessId,
  currency,
  items,
  onCreated,
}: {
  businessId: string;
  currency: string;
  items: ReorderLineInput[];
  onCreated: (supplierName: string) => void;
}) {
  const qc = useQueryClient();
  const [supplierId, setSupplierId] = React.useState("");
  const [notes, setNotes] = React.useState("Auto-generated from reorder suggestions");

  const suppliersQuery = useQuery({
    queryKey: ["suppliers", businessId],
    queryFn: () => supplierApi.list(businessId),
  });
  const suppliers = suppliersQuery.data ?? [];

  const total = items.reduce((sum, i) => sum + i.quantity * i.costPrice, 0);

  const createMut = useMutation({
    mutationFn: () =>
      purchaseOrderApi.create(businessId, {
        supplierId,
        lines: items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitCost: i.costPrice })),
        notes,
      }),
    onSuccess: (po) => {
      qc.invalidateQueries({ queryKey: ["purchase-orders", businessId] });
      onCreated(po.supplierName);
    },
  });

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-border bg-surface-2 p-3">
        <p className="text-xs font-semibold uppercase text-muted-fg">{items.length} item{items.length !== 1 ? "s" : ""}</p>
        <ul className="mt-2 divide-y divide-border/60">
          {items.map((i) => (
            <li key={i.productId} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="min-w-0 truncate">{i.name}</span>
              <span className="tnum shrink-0 text-muted-fg">
                {i.quantity} × {formatMoney(i.costPrice, currency)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex justify-between border-t border-border pt-2 text-sm font-semibold">
          <span>Estimated cost</span>
          <span className="tnum">{formatMoney(total, currency)}</span>
        </div>
      </div>

      {suppliersQuery.isLoading ? (
        <p className="text-sm text-muted-fg">Loading suppliers…</p>
      ) : suppliers.length === 0 ? (
        <div className="flex items-start gap-2 rounded-md bg-warning-subtle px-3 py-2 text-sm text-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            You have no suppliers yet.{" "}
            <Link href="/app/suppliers" className="font-medium underline">
              Add one first
            </Link>
            , then come back to raise the order.
          </span>
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Supplier</label>
            <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} invalid={createMut.isError && !supplierId}>
              <option value="">Choose a supplier…</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Notes</label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </>
      )}

      {createMut.isError && (
        <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{createMut.error instanceof ApiError ? createMut.error.message : "Couldn't create the purchase order."}</span>
        </div>
      )}

      <Button
        size="lg"
        className="w-full"
        disabled={!supplierId || items.length === 0 || createMut.isPending}
        onClick={() => createMut.mutate()}
      >
        {createMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Truck className="size-4" />}
        Create draft purchase order
      </Button>
    </div>
  );
}
