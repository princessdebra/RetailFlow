"use client";

import * as React from "react";
import QRCode from "qrcode";
import { ShieldCheck, TriangleAlert } from "lucide-react";
import type { FiscalReceipt } from "@/lib/api/sales-types";

const PROVIDER_LABEL: Record<string, string> = {
  etims: "KRA eTIMS",
  firs: "FIRS",
  simulated: "Tax invoice",
};

/**
 * The compliance stamp on a receipt: the tax authority's control code and a
 * scannable QR (rendered from the verification URL) so a customer or auditor
 * can confirm the invoice on the authority's portal. This is the visible proof
 * behind "every receipt is KRA-compliant."
 */
export function FiscalStamp({ fiscal }: { fiscal: FiscalReceipt }) {
  const [qrSvg, setQrSvg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (fiscal.status !== "signed" || !fiscal.qrUrl) {
      setQrSvg(null);
      return;
    }
    let active = true;
    QRCode.toString(fiscal.qrUrl, { type: "svg", margin: 0 })
      .then((svg) => active && setQrSvg(svg))
      .catch(() => active && setQrSvg(null));
    return () => {
      active = false;
    };
  }, [fiscal.status, fiscal.qrUrl]);

  if (fiscal.status !== "signed") {
    return (
      <div className="flex items-start gap-2 rounded-md bg-warning-subtle px-3 py-2 text-xs text-warning">
        <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
        <span>Tax receipt couldn&apos;t be signed just now — it will be re-submitted automatically.</span>
      </div>
    );
  }

  const label = PROVIDER_LABEL[fiscal.provider] ?? "Tax invoice";

  return (
    <div className="rounded-lg border border-border bg-surface-2 p-3">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-success">
        <ShieldCheck className="size-3.5" /> {label} verified
      </div>
      <div className="mt-2 flex items-center gap-3">
        {qrSvg && (
          <div
            className="size-20 shrink-0 rounded bg-white p-1 [&>svg]:size-full"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
        )}
        <div className="min-w-0 space-y-0.5 text-xs text-muted-fg">
          <p className="break-all">
            <span className="font-medium text-fg">Control</span> {fiscal.controlCode}
          </p>
          {fiscal.scuId && <p className="break-all">SCU {fiscal.scuId}</p>}
          <p className="text-[10px] leading-tight">Scan to verify this invoice on the tax authority portal.</p>
        </div>
      </div>
    </div>
  );
}
