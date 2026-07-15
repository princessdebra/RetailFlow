"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShoppingCart } from "lucide-react";
import { useActiveBusiness } from "@/lib/hooks";
import { inventoryApi } from "@/lib/api/inventory";
import { useCart } from "@/lib/store/cart";
import { computeTotals } from "@/lib/pricing";
import { formatMoney } from "@/lib/utils";
import type { Sale } from "@/lib/api/sales-types";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "@/components/checkout/product-grid";
import { CartPanel } from "@/components/checkout/cart-panel";
import { HeldCartsStrip } from "@/components/checkout/held-carts-strip";
import { PaymentPanel } from "@/components/checkout/payment-panel";
import { ReceiptView } from "@/components/checkout/receipt-view";

type Stage = { kind: "cart" } | { kind: "pay" } | { kind: "receipt"; sale: Sale };

export default function CheckoutPage() {
  const { business } = useActiveBusiness();
  const businessId = business?.id;
  const currency = business?.currency ?? "USD";
  const taxRate = business?.taxRate ?? 0;
  const qc = useQueryClient();

  const [stage, setStage] = React.useState<Stage>({ kind: "cart" });
  const [mobileCartOpen, setMobileCartOpen] = React.useState(false);
  const holdCurrent = useCart((s) => s.holdCurrent);
  const clearCart = useCart((s) => s.clear);
  const lines = useCart((s) => s.lines);
  const orderDiscount = useCart((s) => s.orderDiscount);
  const mobileTotal = computeTotals(lines, orderDiscount, taxRate).total;
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);

  const stockQuery = useQuery({
    queryKey: ["stock-levels", businessId],
    queryFn: () => inventoryApi.listStockLevels(businessId!),
    enabled: !!businessId,
  });
  const stockById = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const s of stockQuery.data ?? []) map.set(s.product.id, s.onHand);
    return map;
  }, [stockQuery.data]);

  function handleHold() {
    const label = `Hold ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    holdCurrent(label);
  }

  function handleSaleComplete(sale: Sale) {
    setStage({ kind: "receipt", sale });
    clearCart();
    // Stock just changed — refresh everywhere it's shown.
    qc.invalidateQueries({ queryKey: ["stock-levels", businessId] });
    qc.invalidateQueries({ queryKey: ["products", businessId] });
    qc.invalidateQueries({ queryKey: ["inventory-tx", businessId] });
    qc.invalidateQueries({ queryKey: ["customers", businessId] });
  }

  return (
    <div className="-m-5 flex h-[calc(100dvh-3.5rem)] lg:-m-6">
      <div className="min-w-0 flex-1 overflow-hidden p-5 pb-20 lg:p-6 md:pb-6">
        <HeldCartsStrip />
        {businessId && <ProductGrid businessId={businessId} currency={currency} />}
      </div>

      <div className="hidden w-[380px] shrink-0 border-l border-border bg-surface md:flex">
        {businessId && (
          <CartPanel
            businessId={businessId}
            currency={currency}
            taxRate={taxRate}
            stockById={stockById}
            onHold={handleHold}
            onCharge={() => setStage({ kind: "pay" })}
          />
        )}
      </div>

      {/* Mobile / narrow-tablet: cart lives in a sticky bar + drawer instead of a fixed panel. */}
      {lines.length > 0 && (
        <button
          onClick={() => setMobileCartOpen(true)}
          className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-border bg-brand px-5 py-3 text-brand-fg shadow-lg md:hidden"
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            <ShoppingCart className="size-4" /> {itemCount} item{itemCount !== 1 ? "s" : ""}
          </span>
          <span className="tnum text-base font-bold">{formatMoney(mobileTotal, currency)}</span>
        </button>
      )}

      <Drawer open={mobileCartOpen} onOpenChange={setMobileCartOpen}>
        <DrawerContent title="Current sale" description="" className="md:hidden">
          {businessId && (
            <CartPanel
              businessId={businessId}
              currency={currency}
              taxRate={taxRate}
              stockById={stockById}
              onHold={() => {
                handleHold();
                setMobileCartOpen(false);
              }}
              onCharge={() => {
                setMobileCartOpen(false);
                setStage({ kind: "pay" });
              }}
            />
          )}
        </DrawerContent>
      </Drawer>

      <Drawer
        open={stage.kind !== "cart"}
        onOpenChange={(open) => !open && setStage({ kind: "cart" })}
      >
        {stage.kind === "pay" && businessId && (
          <DrawerContent title="Take payment" description="Accepts split tender across methods.">
            <PaymentPanel
              businessId={businessId}
              currency={currency}
              taxRate={taxRate}
              onComplete={handleSaleComplete}
              onCancel={() => setStage({ kind: "cart" })}
            />
          </DrawerContent>
        )}
        {stage.kind === "receipt" && (
          <DrawerContent title="Receipt" description="">
            <ReceiptView
              sale={stage.sale}
              currency={currency}
              onNewSale={() => setStage({ kind: "cart" })}
            />
          </DrawerContent>
        )}
      </Drawer>
    </div>
  );
}
