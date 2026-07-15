"use client";

import { PauseCircle, X } from "lucide-react";
import { useCart } from "@/lib/store/cart";
import { timeAgo } from "@/lib/utils";

export function HeldCartsStrip() {
  const held = useCart((s) => s.held);
  const resume = useCart((s) => s.resume);
  const discard = useCart((s) => s.discardHeld);

  if (held.length === 0) return null;

  return (
    <div className="mb-3 flex flex-wrap gap-2">
      {held.map((h) => (
        <div
          key={h.id}
          className="flex items-center gap-2 rounded-full border border-warning/40 bg-warning-subtle px-3 py-1.5 text-sm"
        >
          <PauseCircle className="size-3.5 text-warning" />
          <button onClick={() => resume(h.id)} className="font-medium text-warning hover:underline">
            {h.label}
          </button>
          <span className="text-xs text-muted-fg">
            {h.lines.length} item{h.lines.length !== 1 ? "s" : ""} · {timeAgo(h.heldAt)} ago
          </span>
          <button
            onClick={() => discard(h.id)}
            className="rounded p-0.5 text-muted-fg hover:text-danger"
            aria-label="Discard held cart"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
