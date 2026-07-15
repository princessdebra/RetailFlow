"use client";

import * as React from "react";
import { Trash2, Tag, ShoppingCart, PauseCircle, Percent } from "lucide-react";
import { useCart } from "@/lib/store/cart";
import { computeTotals, lineGross, lineDiscountAmount } from "@/lib/pricing";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { QuantityStepper } from "@/components/checkout/quantity-stepper";
import { DiscountEditor } from "@/components/checkout/discount-editor";
import { CustomerPicker } from "@/components/checkout/customer-picker";
import type { DiscountType } from "@/lib/api/sales-types";

export function CartPanel({
  businessId,
  currency,
  taxRate,
  stockById,
  onHold,
  onCharge,
}: {
  businessId: string;
  currency: string;
  taxRate: number;
  stockById: Map<string, number>;
  onHold: () => void;
  onCharge: () => void;
}) {
  const { lines, orderDiscount, customerName } = useCart();
  const setQuantity = useCart((s) => s.setQuantity);
  const removeLine = useCart((s) => s.removeLine);
  const setLineDiscount = useCart((s) => s.setLineDiscount);
  const setOrderDiscount = useCart((s) => s.setOrderDiscount);

  const [editingLine, setEditingLine] = React.useState<string | null>(null);
  const [editingOrder, setEditingOrder] = React.useState(false);

  const totals = computeTotals(lines, orderDiscount, taxRate);
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <ShoppingCart className="size-4" /> Current sale
          {itemCount > 0 && <span className="tnum text-muted-fg">({itemCount})</span>}
        </span>
        {customerName && (
          <span className="rounded-full bg-brand-subtle px-2 py-0.5 text-xs font-medium text-brand">
            {customerName}
          </span>
        )}
      </div>

      <div className="shrink-0 px-4 pt-2">
        <CustomerPicker businessId={businessId} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
        {lines.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="Cart is empty"
            description="Scan a barcode or tap a product to add it."
          />
        ) : (
          <ul className="divide-y divide-border">
            {lines.map((line) => {
              const gross = lineGross(line);
              const discountAmt = lineDiscountAmount(line);
              const stock = stockById.get(line.productId) ?? 0;
              return (
                <li key={line.productId} className="py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{line.name}</p>
                      <p className="tnum text-xs text-muted-fg">
                        {formatMoney(line.unitPrice, currency)} each
                      </p>
                    </div>
                    <button
                      onClick={() => removeLine(line.productId)}
                      className="rounded p-1 text-muted-fg transition-colors hover:bg-danger-subtle hover:text-danger"
                      aria-label={`Remove ${line.name}`}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <QuantityStepper
                      size="sm"
                      value={line.quantity}
                      onChange={(q) => setQuantity(line.productId, q)}
                      max={stock}
                    />
                    <div className="flex items-center gap-2">
                      {line.discount && (
                        <span className="tnum text-xs text-success">
                          -{formatMoney(discountAmt, currency)}
                        </span>
                      )}
                      <button
                        onClick={() => setEditingLine(editingLine === line.productId ? null : line.productId)}
                        className="flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-xs text-muted-fg transition-colors hover:bg-surface-2"
                      >
                        <Tag className="size-3" />
                        {line.discount ? "Edit" : "Discount"}
                      </button>
                      <span className="tnum text-sm font-semibold">
                        {formatMoney(gross - discountAmt, currency)}
                      </span>
                    </div>
                  </div>

                  {editingLine === line.productId && (
                    <div className="mt-2">
                      <DiscountEditor
                        discount={line.discount}
                        onChange={(d) => setLineDiscount(line.productId, d)}
                        onClose={() => setEditingLine(null)}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* totals + actions */}
      <div className="shrink-0 border-t border-border px-4 py-3">
        <div className="space-y-1.5">
          <Row label="Subtotal" value={formatMoney(totals.subtotal, currency)} />
          {totals.discountTotal > 0 && (
            <Row
              label="Discount"
              value={`-${formatMoney(totals.discountTotal, currency)}`}
              valueClass="text-success"
            />
          )}
          <div className="flex items-center justify-between text-sm">
            <button
              onClick={() => setEditingOrder((v) => !v)}
              className="flex items-center gap-1 text-muted-fg transition-colors hover:text-brand"
              disabled={lines.length === 0}
            >
              <Percent className="size-3.5" /> Order discount
            </button>
          </div>
          {editingOrder && (
            <DiscountEditor
              discount={orderDiscount}
              onChange={setOrderDiscount}
              onClose={() => setEditingOrder(false)}
            />
          )}
          <Row label={`Tax (${(taxRate * 100).toFixed(0)}%)`} value={formatMoney(totals.taxTotal, currency)} />
          <div className="flex items-center justify-between border-t border-border pt-2">
            <span className="text-base font-semibold">Total</span>
            <span className="tnum text-xl font-bold">{formatMoney(totals.total, currency)}</span>
          </div>
        </div>

        <div className="mt-3 flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            disabled={lines.length === 0}
            onClick={onHold}
          >
            <PauseCircle className="size-4" /> Hold
          </Button>
          <Button
            size="lg"
            className="flex-[2]"
            disabled={lines.length === 0}
            onClick={onCharge}
          >
            Charge {formatMoney(totals.total, currency)}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-fg">{label}</span>
      <span className={`tnum font-medium ${valueClass ?? ""}`}>{value}</span>
    </div>
  );
}
