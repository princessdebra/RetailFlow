"use client";

import * as React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Banknote,
  CreditCard,
  Smartphone,
  Landmark,
  Plus,
  X,
  Loader2,
  TriangleAlert,
  CheckCircle2,
  RotateCcw,
  WifiOff,
} from "lucide-react";
import { submitSale } from "@/lib/offline/checkout";
import { paymentsApi } from "@/lib/api/payments";
import { ApiError } from "@/lib/api/client";
import { useCart } from "@/lib/store/cart";
import { useConnectivity } from "@/lib/store/connectivity";
import type { PaymentMethod, Sale } from "@/lib/api/sales-types";
import type { PaymentIntentStatus } from "@/lib/api/payments-types";
import { computeTotals } from "@/lib/pricing";
import { cn, formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const METHODS: { value: PaymentMethod; label: string; icon: typeof Banknote }[] = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "mobile", label: "Mobile money", icon: Smartphone },
  { value: "transfer", label: "Bank transfer", icon: Landmark },
];

/**
 * A tender row's local state. For `mobile` tenders it also tracks the
 * mobile-money authorization (the STK prompt) — the sale can't complete until
 * every mobile tender reaches {@code confirmed}.
 */
interface TenderRow {
  method: PaymentMethod;
  amount: number;
  phone: string;
  intentId: string | null;
  mmStatus: PaymentIntentStatus | "idle";
  mmReceipt: string | null;
  mmError: string | null;
}

function newRow(method: PaymentMethod, amount: number): TenderRow {
  return { method, amount, phone: "", intentId: null, mmStatus: "idle", mmReceipt: null, mmError: null };
}

export function PaymentPanel({
  businessId,
  currency,
  taxRate,
  onComplete,
  onCancel,
}: {
  businessId: string;
  currency: string;
  taxRate: number;
  onComplete: (sale: Sale) => void;
  onCancel: () => void;
}) {
  const { lines, orderDiscount, customerId, customerName } = useCart();
  const totals = computeTotals(lines, orderDiscount, taxRate);
  const online = useConnectivity((s) => s.online);

  const [tenders, setTenders] = React.useState<TenderRow[]>([newRow("cash", totals.total)]);

  const tenderedTotal = tenders.reduce((sum, t) => sum + (t.amount || 0), 0);
  const remaining = Math.max(0, round2(totals.total - tenderedTotal));
  const changeDue = Math.max(0, round2(tenderedTotal - totals.total));
  const covered = round2(tenderedTotal) >= round2(totals.total);

  // Any mobile tender that hasn't been confirmed on the customer's phone blocks
  // the sale — this is the whole point of the feature.
  const pendingMobile = tenders.some((t) => t.method === "mobile" && t.mmStatus !== "confirmed");

  const checkoutMut = useMutation({
    mutationFn: () =>
      submitSale(businessId, {
        lines,
        orderDiscount,
        taxRate,
        tenders: tenders
          .filter((t) => t.amount > 0)
          .map((t) => ({
            method: t.method,
            amount: t.amount,
            intentId: t.method === "mobile" ? t.intentId ?? undefined : undefined,
          })),
        customerId,
        customerName,
      }),
    onSuccess: (sale) => onComplete(sale),
  });

  function updateTender(i: number, patch: Partial<TenderRow>) {
    setTenders((ts) => ts.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));
  }
  function addTender() {
    setTenders((ts) => [...ts, newRow("cash", Math.max(remaining, 0))]);
  }
  function removeTender(i: number) {
    setTenders((ts) => (ts.length > 1 ? ts.filter((_, idx) => idx !== i) : ts));
  }

  return (
    <div className="space-y-5">
      <div className="rounded-lg bg-surface-2 p-4 text-center">
        <p className="text-sm text-muted-fg">Total due</p>
        <p className="tnum text-3xl font-bold">{formatMoney(totals.total, currency)}</p>
      </div>

      {!online && (
        <div className="flex items-start gap-2 rounded-md bg-warning-subtle px-3 py-2 text-sm text-warning">
          <WifiOff className="mt-0.5 size-4 shrink-0" />
          <span>You&apos;re offline — this sale is saved on this device and syncs automatically when you reconnect. Mobile money needs a connection, so it&apos;s unavailable now.</span>
        </div>
      )}

      <div className="space-y-3">
        <p className="text-sm font-semibold">Tender</p>
        {tenders.map((t, i) => (
          <TenderRowView
            key={i}
            tender={t}
            currency={currency}
            online={online}
            canRemove={tenders.length > 1}
            onChange={(patch) => updateTender(i, patch)}
            onRemove={() => removeTender(i)}
          />
        ))}
        <Button type="button" variant="ghost" size="sm" onClick={addTender}>
          <Plus className="size-4" /> Split payment
        </Button>
      </div>

      <div className="space-y-1 rounded-md bg-surface-2 px-3 py-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-fg">Tendered</span>
          <span className="tnum font-medium">{formatMoney(tenderedTotal, currency)}</span>
        </div>
        {covered ? (
          <div className="flex justify-between text-success">
            <span>Change due</span>
            <span className="tnum font-semibold">{formatMoney(changeDue, currency)}</span>
          </div>
        ) : (
          <div className="flex justify-between text-warning">
            <span>Remaining</span>
            <span className="tnum font-semibold">{formatMoney(remaining, currency)}</span>
          </div>
        )}
      </div>

      {checkoutMut.isError && (
        <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            {checkoutMut.error instanceof ApiError ? checkoutMut.error.message : "Checkout failed."}
          </span>
        </div>
      )}

      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel} disabled={checkoutMut.isPending}>
          Back to cart
        </Button>
        <Button
          type="button"
          size="lg"
          className="flex-[2]"
          disabled={!covered || pendingMobile || checkoutMut.isPending}
          onClick={() => checkoutMut.mutate()}
        >
          {checkoutMut.isPending && <Loader2 className="size-4 animate-spin" />}
          {pendingMobile ? "Waiting for payment…" : !online ? "Save sale (offline)" : "Complete sale"}
        </Button>
      </div>
    </div>
  );
}

/**
 * One tender row. For non-mobile methods it's just a method picker + amount.
 * For `mobile` it grows the STK flow: enter the phone, push a prompt, and poll
 * the intent until the customer confirms — locking the amount once a prompt is
 * out so the confirmed figure can't drift from what was charged.
 */
function TenderRowView({
  tender,
  currency,
  online,
  canRemove,
  onChange,
  onRemove,
}: {
  tender: TenderRow;
  currency: string;
  online: boolean;
  canRemove: boolean;
  onChange: (patch: Partial<TenderRow>) => void;
  onRemove: () => void;
}) {
  const isMobile = tender.method === "mobile";
  const locked = isMobile && tender.intentId != null; // prompt sent — don't let amount/method drift

  const initiateMut = useMutation({
    mutationFn: () => paymentsApi.initiateMobile({ phone: tender.phone, amount: tender.amount }),
    onSuccess: (intent) =>
      onChange({ intentId: intent.id, mmStatus: intent.status, mmError: null, mmReceipt: intent.receipt ?? null }),
  });

  // Poll the intent while a prompt is out on the customer's phone.
  const statusQuery = useQuery({
    queryKey: ["mm-status", tender.intentId],
    queryFn: () => paymentsApi.getMobileStatus(tender.intentId!),
    enabled: isMobile && tender.intentId != null && tender.mmStatus === "pending",
    refetchInterval: (q) => (q.state.data?.status === "pending" ? 2000 : false),
  });

  React.useEffect(() => {
    const data = statusQuery.data;
    if (!data || data.status === tender.mmStatus) return;
    onChange({
      mmStatus: data.status,
      mmReceipt: data.receipt ?? null,
      mmError: data.failureReason ?? null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusQuery.data?.status]);

  function changeMethod(method: PaymentMethod) {
    if (method === tender.method) return;
    // Switching methods drops any in-flight mobile authorization.
    onChange({ method, intentId: null, mmStatus: "idle", mmReceipt: null, mmError: null });
  }

  function resetMobile() {
    initiateMut.reset();
    onChange({ intentId: null, mmStatus: "idle", mmReceipt: null, mmError: null });
  }

  const phoneValid = tender.phone.replace(/\D/g, "").length >= 9;

  return (
    <div className="space-y-2 rounded-md border border-border p-2">
      <div className="flex items-center gap-2">
        <div className="flex rounded-md border border-border p-0.5">
          {METHODS.map((m) => {
            // Mobile money can't be confirmed without a connection.
            const disabled = locked || (m.value === "mobile" && !online);
            return (
              <button
                key={m.value}
                type="button"
                title={m.value === "mobile" && !online ? "Mobile money needs a connection" : m.label}
                disabled={disabled}
                onClick={() => changeMethod(m.value)}
                className={cn(
                  "grid size-8 place-items-center rounded-[5px] transition-colors disabled:opacity-40",
                  tender.method === m.value ? "bg-brand text-brand-fg" : "text-muted-fg hover:bg-surface-2"
                )}
              >
                <m.icon className="size-4" />
              </button>
            );
          })}
        </div>
        <Input
          type="number"
          min="0"
          step="0.01"
          disabled={locked}
          value={tender.amount || ""}
          onChange={(e) => onChange({ amount: parseFloat(e.target.value) || 0 })}
          className="flex-1"
        />
        {canRemove && (
          <button
            onClick={onRemove}
            className="rounded p-1.5 text-muted-fg hover:bg-danger-subtle hover:text-danger"
            aria-label="Remove tender"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {isMobile && <MobileMoneyControls
        tender={tender}
        currency={currency}
        phoneValid={phoneValid}
        initiating={initiateMut.isPending}
        initiateError={initiateMut.error instanceof ApiError ? initiateMut.error.message : initiateMut.isError ? "Couldn't reach the payment service." : null}
        onPhoneChange={(phone) => onChange({ phone })}
        onRequest={() => initiateMut.mutate()}
        onReset={resetMobile}
      />}
    </div>
  );
}

function MobileMoneyControls({
  tender,
  currency,
  phoneValid,
  initiating,
  initiateError,
  onPhoneChange,
  onRequest,
  onReset,
}: {
  tender: TenderRow;
  currency: string;
  phoneValid: boolean;
  initiating: boolean;
  initiateError: string | null;
  onPhoneChange: (phone: string) => void;
  onRequest: () => void;
  onReset: () => void;
}) {
  // Confirmed — the whole marketing promise, made visible.
  if (tender.mmStatus === "confirmed") {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md bg-success-subtle px-3 py-2 text-sm text-success">
        <span className="flex items-center gap-2 font-medium">
          <CheckCircle2 className="size-4" />
          Payment confirmed{tender.mmReceipt ? ` · ${tender.mmReceipt}` : ""}
        </span>
        <button onClick={onReset} className="text-muted-fg hover:text-fg" title="Redo" aria-label="Redo payment">
          <RotateCcw className="size-3.5" />
        </button>
      </div>
    );
  }

  // Prompt is on the customer's phone — waiting for their PIN.
  if (tender.mmStatus === "pending") {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md bg-brand-subtle px-3 py-2 text-sm text-brand">
        <span className="flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" />
          Prompt sent to {tender.phone} — waiting for PIN…
        </span>
        <button onClick={onReset} className="text-muted-fg hover:text-fg" title="Cancel" aria-label="Cancel prompt">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  // idle or failed — enter/confirm the number and push a prompt.
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Input
          type="tel"
          inputMode="numeric"
          placeholder="Customer phone e.g. 0712 345 678"
          value={tender.phone}
          onChange={(e) => onPhoneChange(e.target.value)}
          className="flex-1"
        />
        <Button
          type="button"
          size="sm"
          disabled={!phoneValid || tender.amount <= 0 || initiating}
          onClick={onRequest}
        >
          {initiating ? <Loader2 className="size-4 animate-spin" /> : <Smartphone className="size-4" />}
          Request {formatMoney(tender.amount, currency)}
        </Button>
      </div>
      {(tender.mmError || initiateError) && (
        <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{tender.mmError ?? initiateError}</span>
        </div>
      )}
    </div>
  );
}

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
