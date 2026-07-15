import { z } from "zod";

/* ============================================================
   Supplier & purchasing contract. PO status flow:
     draft → sent → received → closed
   Receiving a PO line writes a `po_receipt` transaction to the
   inventory ledger — same append-only mechanism as Module 5.
   Mirrors:
     GET/POST         /suppliers
     PUT              /suppliers/{id}
     GET/POST         /purchase-orders
     POST             /purchase-orders/{id}/receive
   ============================================================ */

export const supplierSchema = z.object({
  id: z.string(),
  businessId: z.string(),
  name: z.string(),
  contactName: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  createdAt: z.string(),
});
export type Supplier = z.infer<typeof supplierSchema>;

export const supplierInputSchema = z.object({
  name: z.string().min(1, "Supplier name is required"),
  contactName: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Enter a valid email").or(z.literal("")).optional(),
});
export type SupplierInput = z.infer<typeof supplierInputSchema>;

export const poStatusSchema = z.enum(["draft", "sent", "received", "closed"]);
export type POStatus = z.infer<typeof poStatusSchema>;

export const poLineSchema = z.object({
  productId: z.string(),
  productName: z.string(),
  sku: z.string(),
  quantity: z.number().int().positive(),
  unitCost: z.number().min(0),
  receivedQty: z.number().int().min(0),
});
export type POLine = z.infer<typeof poLineSchema>;

export const purchaseOrderSchema = z.object({
  id: z.string(),
  businessId: z.string(),
  supplierId: z.string(),
  supplierName: z.string(),
  status: poStatusSchema,
  lines: z.array(poLineSchema),
  notes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type PurchaseOrder = z.infer<typeof purchaseOrderSchema>;

export const poLineInputSchema = z.object({
  productId: z.string().min(1, "Pick a product"),
  quantity: z.coerce.number().int().min(1, "At least 1"),
  unitCost: z.coerce.number().min(0, "0 or more"),
});
export type POLineInput = z.infer<typeof poLineInputSchema>;

export const poInputSchema = z.object({
  supplierId: z.string().min(1, "Pick a supplier"),
  lines: z.array(poLineInputSchema).min(1, "Add at least one line item"),
  notes: z.string().optional(),
});
export type POInput = z.infer<typeof poInputSchema>;

export const PO_STATUS_LABEL: Record<POStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  received: "Received",
  closed: "Closed",
};

export const PO_STATUS_TONE: Record<POStatus, "neutral" | "info" | "success" | "brand"> = {
  draft: "neutral",
  sent: "info",
  received: "success",
  closed: "brand",
};
