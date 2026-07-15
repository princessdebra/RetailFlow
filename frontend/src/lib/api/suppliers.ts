import { ApiError } from "./client";
import { authedJson } from "./http";
import { catalogApi } from "./catalog";
import { inventoryApi } from "./inventory";
import { useAuth } from "@/lib/store/auth";
import type {
  Supplier,
  SupplierInput,
  PurchaseOrder,
  POInput,
  POLine,
  POStatus,
} from "./supplier-types";

const USE_MOCKS = (process.env.NEXT_PUBLIC_USE_MOCKS ?? "true") === "true";

function delay<T>(value: T, ms = 300): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

/* ---- supplier seeds ---- */
function seedSuppliers(businessId: string): Supplier[] {
  const now = new Date().toISOString();
  if (businessId === "biz_meridian") {
    return [
      { id: "sup_pharm1", businessId, name: "MedSource Distributors", contactName: "Alice Wangari", phone: "+254711100100", email: "orders@medsource.example", createdAt: now },
      { id: "sup_pharm2", businessId, name: "HealthLine Supplies", contactName: "Ben Oduya", phone: "+254711100101", email: null, createdAt: now },
    ];
  }
  if (businessId === "biz_ironworks") {
    return [
      { id: "sup_hard1", businessId, name: "SteelWorks Ltd", contactName: "James Ndirangu", phone: "+254722200200", email: "sales@steelworks.example", createdAt: now },
      { id: "sup_hard2", businessId, name: "PlumbPro Kenya", contactName: null, phone: "+254722200201", email: null, createdAt: now },
    ];
  }
  return [];
}

function seedPOs(businessId: string): PurchaseOrder[] {
  const now = new Date().toISOString();
  if (businessId === "biz_meridian") {
    return [
      {
        id: "po_m1", businessId, supplierId: "sup_pharm1", supplierName: "MedSource Distributors",
        status: "sent",
        lines: [
          { productId: "p_MED-PARA-500", productName: "Paracetamol 500mg (100ct)", sku: "MED-PARA-500", quantity: 50, unitCost: 3.2, receivedQty: 0 },
          { productId: "p_MED-AMOX-250", productName: "Amoxicillin 250mg", sku: "MED-AMOX-250", quantity: 30, unitCost: 4.1, receivedQty: 0 },
        ],
        notes: "Monthly restock", createdAt: now, updatedAt: now,
      },
    ];
  }
  if (businessId === "biz_ironworks") {
    return [
      {
        id: "po_h1", businessId, supplierId: "sup_hard1", supplierName: "SteelWorks Ltd",
        status: "draft",
        lines: [
          { productId: "p_FAS-SCRW-2G", productName: 'Galvanized screws 2" (box)', sku: "FAS-SCRW-2G", quantity: 100, unitCost: 4.0, receivedQty: 0 },
        ],
        notes: null, createdAt: now, updatedAt: now,
      },
    ];
  }
  return [];
}

const supStore = new Map<string, Supplier[]>();
const poStore = new Map<string, PurchaseOrder[]>();
function suppliers(bid: string) { if (!supStore.has(bid)) supStore.set(bid, seedSuppliers(bid)); return supStore.get(bid)!; }
function orders(bid: string) { if (!poStore.has(bid)) poStore.set(bid, seedPOs(bid)); return poStore.get(bid)!; }

export const supplierApi = {
  async list(businessId: string): Promise<Supplier[]> {
    if (USE_MOCKS) return delay([...suppliers(businessId)]);
    return authedJson<Supplier[]>(`/suppliers?businessId=${businessId}`);
  },

  async create(businessId: string, input: SupplierInput): Promise<Supplier> {
    if (USE_MOCKS) {
      const list = suppliers(businessId);
      const supplier: Supplier = {
        id: `sup_${Date.now()}`,
        businessId,
        name: input.name,
        contactName: input.contactName?.trim() || null,
        phone: input.phone?.trim() || null,
        email: input.email?.trim() || null,
        createdAt: new Date().toISOString(),
      };
      list.unshift(supplier);
      return delay(supplier);
    }
    return authedJson<Supplier>(`/suppliers`, {
      method: "POST",
      body: JSON.stringify({ businessId, ...input }),
    });
  },

  async update(businessId: string, id: string, input: SupplierInput): Promise<Supplier> {
    if (USE_MOCKS) {
      const list = suppliers(businessId);
      const existing = list.find((s) => s.id === id);
      if (!existing) throw new ApiError(404, "Supplier not found.");
      Object.assign(existing, {
        name: input.name,
        contactName: input.contactName?.trim() || null,
        phone: input.phone?.trim() || null,
        email: input.email?.trim() || null,
      });
      return delay({ ...existing });
    }
    return authedJson<Supplier>(`/suppliers/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },
};

function actorName(): string {
  return useAuth.getState().session?.user.name ?? "Unknown";
}

export const purchaseOrderApi = {
  async list(businessId: string): Promise<PurchaseOrder[]> {
    if (USE_MOCKS) return delay([...orders(businessId)]);
    return authedJson<PurchaseOrder[]>(`/purchase-orders?businessId=${businessId}`);
  },

  async create(businessId: string, input: POInput): Promise<PurchaseOrder> {
    if (USE_MOCKS) {
      const sup = suppliers(businessId).find((s) => s.id === input.supplierId);
      if (!sup) throw new ApiError(404, "Supplier not found.");
      const products = await catalogApi.listProducts(businessId);
      const lines: POLine[] = input.lines.map((l) => {
        const p = products.find((x) => x.id === l.productId);
        return {
          productId: l.productId,
          productName: p?.name ?? "Unknown",
          sku: p?.sku ?? "",
          quantity: l.quantity,
          unitCost: l.unitCost,
          receivedQty: 0,
        };
      });
      const po: PurchaseOrder = {
        id: `po_${Date.now()}`,
        businessId,
        supplierId: sup.id,
        supplierName: sup.name,
        status: "draft",
        lines,
        notes: input.notes?.trim() || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      orders(businessId).unshift(po);
      return delay(po);
    }
    return authedJson<PurchaseOrder>(`/purchase-orders`, {
      method: "POST",
      body: JSON.stringify({ businessId, ...input }),
    });
  },

  async updateStatus(businessId: string, id: string, status: POStatus): Promise<PurchaseOrder> {
    if (USE_MOCKS) {
      const po = orders(businessId).find((p) => p.id === id);
      if (!po) throw new ApiError(404, "PO not found.");
      const ALLOWED: Record<POStatus, POStatus[]> = {
        draft: ["sent"],
        sent: ["received"],
        received: ["closed"],
        closed: [],
      };
      if (!ALLOWED[po.status].includes(status)) {
        throw new ApiError(422, `Can't move from "${po.status}" to "${status}".`);
      }
      po.status = status;
      po.updatedAt = new Date().toISOString();
      return delay({ ...po });
    }
    return authedJson<PurchaseOrder>(`/purchase-orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  /**
   * Receive a PO — writes a `po_receipt` inventory transaction per line.
   * Validates the PO is in `sent` status, then appends stock and moves to `received`.
   */
  async receive(businessId: string, id: string): Promise<PurchaseOrder> {
    if (USE_MOCKS) {
      const po = orders(businessId).find((p) => p.id === id);
      if (!po) throw new ApiError(404, "PO not found.");
      if (po.status !== "sent") {
        throw new ApiError(422, "Only a 'sent' PO can be received.");
      }
      // Append a po_receipt ledger transaction per line — the same immutable
      // mechanism as manual receipts, so stock truth is never fragmented.
      for (const line of po.lines) {
        const qty = line.quantity - line.receivedQty;
        if (qty > 0) {
          await inventoryApi.receive(businessId, {
            productId: line.productId,
            quantity: qty,
            reference: `PO ${po.id} from ${po.supplierName}`,
          });
          line.receivedQty = line.quantity;
        }
      }
      po.status = "received";
      po.updatedAt = new Date().toISOString();
      return delay({ ...po });
    }
    return authedJson<PurchaseOrder>(`/purchase-orders/${id}/receive`, { method: "POST" });
  },
};
