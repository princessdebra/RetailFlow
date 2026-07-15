import { create } from "zustand";
import type { SaleLine, DiscountType, HeldCart } from "@/lib/api/sales-types";

interface CartState {
  lines: SaleLine[];
  orderDiscount: { type: DiscountType; value: number } | null;
  customerId: string | null;
  customerName: string | null;
  held: HeldCart[];

  addProduct: (p: { productId: string; name: string; sku: string; unitPrice: number }, maxQty?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeLine: (productId: string) => void;
  setLineDiscount: (productId: string, discount: { type: DiscountType; value: number } | null) => void;
  setOrderDiscount: (discount: { type: DiscountType; value: number } | null) => void;
  setCustomer: (id: string | null, name: string | null) => void;
  clear: () => void;

  holdCurrent: (label: string) => void;
  resume: (id: string) => void;
  discardHeld: (id: string) => void;
}

export const useCart = create<CartState>((set, get) => ({
  lines: [],
  orderDiscount: null,
  customerId: null,
  customerName: null,
  held: [],

  addProduct: (p, maxQty) => {
    set((s) => {
      const existing = s.lines.find((l) => l.productId === p.productId);
      if (existing) {
        const nextQty = maxQty !== undefined ? Math.min(existing.quantity + 1, Math.max(maxQty, 0)) : existing.quantity + 1;
        return {
          lines: s.lines.map((l) =>
            l.productId === p.productId ? { ...l, quantity: nextQty } : l
          ),
        };
      }
      const qty = maxQty !== undefined ? Math.min(1, Math.max(maxQty, 0)) : 1;
      if (qty <= 0) return s; // out of stock — no-op, caller shows the reason
      return {
        lines: [
          ...s.lines,
          { productId: p.productId, name: p.name, sku: p.sku, unitPrice: p.unitPrice, quantity: qty, discount: null },
        ],
      };
    });
  },

  setQuantity: (productId, quantity) => {
    set((s) => ({
      lines:
        quantity <= 0
          ? s.lines.filter((l) => l.productId !== productId)
          : s.lines.map((l) => (l.productId === productId ? { ...l, quantity } : l)),
    }));
  },

  removeLine: (productId) =>
    set((s) => ({ lines: s.lines.filter((l) => l.productId !== productId) })),

  setLineDiscount: (productId, discount) =>
    set((s) => ({
      lines: s.lines.map((l) => (l.productId === productId ? { ...l, discount } : l)),
    })),

  setOrderDiscount: (discount) => set({ orderDiscount: discount }),
  setCustomer: (id, name) => set({ customerId: id, customerName: name }),

  clear: () => set({ lines: [], orderDiscount: null, customerId: null, customerName: null }),

  holdCurrent: (label) => {
    const s = get();
    if (s.lines.length === 0) return;
    const held: HeldCart = {
      id: `hold_${Date.now()}`,
      label,
      lines: s.lines,
      orderDiscount: s.orderDiscount,
      customerId: s.customerId,
      customerName: s.customerName,
      heldAt: new Date().toISOString(),
    };
    set({
      held: [held, ...s.held],
      lines: [],
      orderDiscount: null,
      customerId: null,
      customerName: null,
    });
  },

  resume: (id) => {
    const s = get();
    const cart = s.held.find((h) => h.id === id);
    if (!cart) return;
    set({
      lines: cart.lines,
      orderDiscount: cart.orderDiscount,
      customerId: cart.customerId,
      customerName: cart.customerName,
      held: s.held.filter((h) => h.id !== id),
    });
  },

  discardHeld: (id) => set((s) => ({ held: s.held.filter((h) => h.id !== id) })),
}));
