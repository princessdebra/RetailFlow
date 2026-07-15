"use client";

import { CheckCircle2, Receipt as ReceiptIcon, WifiOff } from "lucide-react";
import type { Sale } from "@/lib/api/sales-types";
import { lineGross, lineDiscountAmount } from "@/lib/pricing";
import { formatMoney, timeAgo } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FiscalStamp } from "./fiscal-stamp";

const METHOD_LABEL: Record<string, string> = {
  cash: "Cash",
  card: "Card",
  mobile: "Mobile money",
  transfer: "Bank transfer",
};

export function ReceiptView({ sale, currency, onNewSale }: { sale: Sale; currency: string; onNewSale: () => void }) {
  const pending = sale.pending === true;
  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-2 text-center">
        <div
          className={
            pending
              ? "grid size-11 place-items-center rounded-full bg-warning-subtle text-warning"
              : "grid size-11 place-items-center rounded-full bg-success-subtle text-success"
          }
        >
          {pending ? <WifiOff className="size-5" /> : <CheckCircle2 className="size-5" />}
        </div>
        <p className="text-base font-semibold">{pending ? "Saved offline" : "Sale complete"}</p>
        <p className="text-sm text-muted-fg">
          {pending ? "Syncs automatically when you reconnect" : `Receipt ${sale.receiptNo}`}
        </p>
      </div>

      <div className="rounded-lg border border-dashed border-border bg-surface-2 p-4">
        <div className="flex items-center justify-between text-xs text-muted-fg">
          <span className="flex items-center gap-1">
            <ReceiptIcon className="size-3.5" /> {sale.receiptNo}
          </span>
          <span>{timeAgo(sale.createdAt)} ago</span>
        </div>

        <div className="mt-3 space-y-2 border-y border-border/70 py-3">
          {sale.lines.map((line) => {
            const gross = lineGross(line);
            const disc = lineDiscountAmount(line);
            return (
              <div key={line.productId} className="flex justify-between text-sm">
                <div>
                  <p className="font-medium">{line.name}</p>
                  <p className="tnum text-xs text-muted-fg">
                    {line.quantity} × {formatMoney(line.unitPrice, currency)}
                    {disc > 0 && ` − ${formatMoney(disc, currency)}`}
                  </p>
                </div>
                <span className="tnum font-medium">{formatMoney(gross - disc, currency)}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between text-muted-fg">
            <span>Subtotal</span>
            <span className="tnum">{formatMoney(sale.subtotal, currency)}</span>
          </div>
          {sale.discountTotal > 0 && (
            <div className="flex justify-between text-success">
              <span>Discount</span>
              <span className="tnum">-{formatMoney(sale.discountTotal, currency)}</span>
            </div>
          )}
          <div className="flex justify-between text-muted-fg">
            <span>Tax</span>
            <span className="tnum">{formatMoney(sale.taxTotal, currency)}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-1.5 text-base font-semibold">
            <span>Total</span>
            <span className="tnum">{formatMoney(sale.total, currency)}</span>
          </div>
        </div>

        <div className="mt-3 space-y-1 border-t border-border pt-3 text-xs text-muted-fg">
          {sale.tenders.map((t, i) => (
            <div key={i} className="flex justify-between">
              <span>{METHOD_LABEL[t.method]}</span>
              <span className="tnum">{formatMoney(t.amount, currency)}</span>
            </div>
          ))}
          <div className="flex justify-between pt-1">
            <span>Cashier</span>
            <span>{sale.cashierName}</span>
          </div>
          {sale.customerName && (
            <div className="flex justify-between">
              <span>Customer</span>
              <span>{sale.customerName}</span>
            </div>
          )}
        </div>
      </div>

      {sale.fiscal ? (
        <FiscalStamp fiscal={sale.fiscal} />
      ) : pending ? (
        <p className="rounded-md bg-warning-subtle px-3 py-2 text-center text-xs text-warning">
          The tax invoice is issued automatically when this sale syncs.
        </p>
      ) : null}

      <p className="text-center text-xs text-muted-fg">
        Print and email receipt delivery are coming in a later pass — this is the receipt
        content that will be sent.
      </p>

      <Button size="lg" className="w-full" onClick={onNewSale}>
        Start next sale
      </Button>
    </div>
  );
}
