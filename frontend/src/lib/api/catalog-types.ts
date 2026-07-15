import { z } from "zod";

/* ============================================================
   Product & category contract — extends src/lib/api/types.ts.
   Custom attributes are the mechanism that lets one schema serve
   every industry: a business configures which attributes its
   products carry (expiry date for a pharmacy, serial number for
   electronics, variant for cosmetics) instead of branching code
   per vertical. Stored as flexible key-value/JSON on the backend.
   ============================================================ */

export const attributeTypeSchema = z.enum(["text", "number", "date"]);
export type AttributeType = z.infer<typeof attributeTypeSchema>;

export const attributeDefSchema = z.object({
  key: z.string(), // stable key used in product.attributes
  label: z.string(), // shown in the UI
  type: attributeTypeSchema,
  required: z.boolean(),
});
export type AttributeDef = z.infer<typeof attributeDefSchema>;

export const categorySchema = z.object({
  id: z.string(),
  businessId: z.string(),
  name: z.string(),
  parentId: z.string().nullable(), // one level of nesting: parent/child
});
export type Category = z.infer<typeof categorySchema>;

export const productSchema = z.object({
  id: z.string(),
  businessId: z.string(),
  sku: z.string(),
  barcode: z.string().nullable(),
  name: z.string(),
  categoryId: z.string().nullable(),
  costPrice: z.number(),
  sellingPrice: z.number(),
  reorderLevel: z.number(),
  onHand: z.number(), // denormalized for the catalog list; inventory module owns the ledger
  /** Flexible key-value bag, keyed by AttributeDef.key. */
  attributes: z.record(z.string(), z.string()),
  status: z.enum(["active", "archived"]),
  icon: z.string(), // key into PRODUCT_ICONS — stand-in product image until uploads exist
  createdAt: z.string(),
});
export type Product = z.infer<typeof productSchema>;

export const productInputSchema = z
  .object({
    sku: z.string().min(1, "SKU is required"),
    barcode: z.string().optional(),
    name: z.string().min(1, "Name is required"),
    categoryId: z.string().nullable(),
    costPrice: z.coerce.number().min(0, "Must be 0 or more"),
    sellingPrice: z.coerce.number().min(0, "Must be 0 or more"),
    reorderLevel: z.coerce.number().min(0, "Must be 0 or more"),
    attributes: z.record(z.string(), z.string()),
  })
  .refine((v) => v.sellingPrice >= v.costPrice, {
    message: "Selling price can’t be less than cost price",
    path: ["sellingPrice"],
  });
export type ProductInput = z.infer<typeof productInputSchema>;
