"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Send, PackageCheck, Lock, Loader2, TriangleAlert } from "lucide-react";
import { purchaseOrderApi } from "@/lib/api/suppliers";
import { ApiError } from "@/lib/api/client";
import {
  PO_STATUS_LABEL,
  PO_STATUS_TONE,
  type PurchaseOrder,
  type POStatus,
} from "@/lib/api/supplier-types";
import { formatMoney } from "@/lib/utils";
import { Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const NEXT_ACTION: Partial<Record<POStatus, { label: string; next: POStatus; icon: typeof Send; variant?: "primary" | "danger" }>> = {
  draft: { label: "Mark as sent", next: "sent", icon: Send },
  sent: { label: "Receive goods", next: "received", icon: PackageCheck },
  received: { label: "Close PO", next: "closed", icon: Lock },
};

export function PODetail({
  businessId,
  po,
  currency,
  onDone,
}: {
  businessId: string;
  po: PurchaseOrder;
  currency: string;
  onDone: () => void;
}) {
  const qc = useQueryClient();

  const statusMut = useMutation({
    mutationFn: () => purchaseOrderApi.updateStatus(businessId, po.id, action!.next),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-orders", businessId] });
      onDone();
    },
  });

  const receiveMut = useMutation({
    mutationFn: () => purchaseOrderApi.receive(businessId, po.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-orders", businessId] });
      qc.invalidateQueries({ queryKey: ["stock-levels", businessId] });
      qc.invalidateQueries({ queryKey: ["inventory-tx", businessId] });
      onDone();
    },
  });

  const action = NEXT_ACTION[po.status];
  const isReceive = po.status === "sent";
  const mut = isReceive ? receiveMut : statusMut;
  const lineTotal = po.lines.reduce((sum, l) => sum + l.quantity * l.unitCost, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-fg">Supplier</p>
          <p className="font-semibold">{po.supplierName}</p>
        </div>
        <Badge tone={PO_STATUS_TONE[po.status]}>{PO_STATUS_LABEL[po.status]}</Badge>
      </div>

      <div className="rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-caption uppercase text-muted-fg">
              <th className="px-3 py-2 font-semibold">Product</th>
              <th className="px-3 py-2 text-right font-semibold">Qty</th>
              <th className="px-3 py-2 text-right font-semibold">Unit cost</th>
              <th className="px-3 py-2 text-right font-semibold">Line total</th>
              {po.status === "received" && <th className="px-3 py-2 text-right font-semibold">Received</th>}
            </tr>
          </thead>
          <tbody>
            {po.lines.map((line, i) => (
              <tr key={i} className="border-b border-border/60 last:border-0">
                <td className="px-3 py-2.5">
                  <p className="font-medium">{line.productName}</p>
                  <p className="text-xs text-muted-fg">{line.sku}</p>
                </td>
                <td className="px-3 py-2.5 text-right tnum">{line.quantity}</td>
                <td className="px-3 py-2.5 text-right tnum">{formatMoney(line.unitCost, currency)}</td>
                <td className="px-3 py-2.5 text-right tnum font-medium">
                  {formatMoney(line.quantity * line.unitCost, currency)}
                </td>
                {po.status === "received" && (
                  <td className="px-3 py-2.5 text-right tnum text-success">{line.receivedQty}</td>
                )}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border">
              <td colSpan={3} className="px-3 py-2.5 text-right font-semibold">Total</td>
              <td className="px-3 py-2.5 text-right tnum font-bold">{formatMoney(lineTotal, currency)}</td>
              {po.status === "received" && <td />}
            </tr>
          </tfoot>
        </table>
      </div>

      {po.notes && (
        <div className="rounded-md bg-surface-2 px-3 py-2 text-sm text-muted-fg">
          <span className="font-medium text-fg">Notes:</span> {po.notes}
        </div>
      )}

      {mut.isError && (
        <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{mut.error instanceof ApiError ? mut.error.message : "Action failed."}</span>
        </div>
      )}

      {action && (
        <Button
          size="lg"
          className="w-full"
          disabled={mut.isPending}
          onClick={() => mut.mutate()}
        >
          {mut.isPending && <Loader2 className="size-4 animate-spin" />}
          <action.icon className="size-4" />
          {action.label}
          {isReceive && " (updates inventory)"}
        </Button>
      )}
    </div>
  );
}
