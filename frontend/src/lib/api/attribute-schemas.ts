import { ApiError } from "./client";
import { authedJson } from "./http";
import type { AttributeDef } from "./catalog-types";

/* ============================================================
   What makes RetailFlow industry-agnostic: each business gets a
   small, configurable set of extra product fields. The product
   table and form never change — only this list does. A pharmacy
   gets "Expiry date"; an electronics store gets "Serial number".
   Editable from Settings → Product fields. Real backend:
   businesses.attribute_schema (JSON column), mutated via PUT.
   ============================================================ */

const USE_MOCKS = (process.env.NEXT_PUBLIC_USE_MOCKS ?? "true") === "true";

function delay<T>(value: T, ms = 250): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

function seed(businessId: string): AttributeDef[] {
  if (businessId === "biz_meridian") {
    return [
      { key: "expiry_date", label: "Expiry date", type: "date", required: true },
      { key: "batch_no", label: "Batch number", type: "text", required: false },
    ];
  }
  if (businessId === "biz_ironworks") {
    return [
      { key: "serial_no", label: "Serial number", type: "text", required: false },
      { key: "variant", label: "Size / variant", type: "text", required: false },
    ];
  }
  return [];
}

const store = new Map<string, AttributeDef[]>();
function bucket(businessId: string): AttributeDef[] {
  if (!store.has(businessId)) store.set(businessId, seed(businessId));
  return store.get(businessId)!;
}

/** Sync read — used by the product form, which reads the schema synchronously
 *  at render time rather than through a query (it's just an array lookup). */
export function attributeSchemaFor(businessId: string): AttributeDef[] {
  return bucket(businessId);
}

export const attributeSchemaApi = {
  async list(businessId: string): Promise<AttributeDef[]> {
    if (USE_MOCKS) return delay([...bucket(businessId)]);
    return authedJson<AttributeDef[]>(`/businesses/${businessId}/attribute-schema`);
  },

  async set(businessId: string, defs: AttributeDef[]): Promise<AttributeDef[]> {
    if (USE_MOCKS) {
      const keys = defs.map((d) => d.key.trim());
      if (keys.some((k) => !k)) throw new ApiError(422, "Every field needs a key.");
      if (new Set(keys).size !== keys.length) {
        throw new ApiError(409, "Field keys must be unique.");
      }
      store.set(businessId, defs);
      return delay([...defs]);
    }
    return authedJson<AttributeDef[]>(`/businesses/${businessId}/attribute-schema`, {
      method: "PUT",
      body: JSON.stringify(defs),
    });
  },
};

/** A reasonable starter schema per industry, applied at onboarding time later. */
export const SUGGESTED_ATTRIBUTES: Record<string, AttributeDef[]> = {
  Pharmacy: [
    { key: "expiry_date", label: "Expiry date", type: "date", required: true },
    { key: "batch_no", label: "Batch number", type: "text", required: false },
  ],
  "Electronics store": [
    { key: "serial_no", label: "Serial number", type: "text", required: false },
    { key: "warranty_months", label: "Warranty (months)", type: "number", required: false },
  ],
  "Hardware store": [
    { key: "serial_no", label: "Serial number", type: "text", required: false },
    { key: "variant", label: "Size / variant", type: "text", required: false },
  ],
  "Cosmetics shop": [
    { key: "variant", label: "Shade / variant", type: "text", required: false },
    { key: "expiry_date", label: "Expiry date", type: "date", required: false },
  ],
  Bookstore: [
    { key: "isbn", label: "ISBN", type: "text", required: false },
    { key: "author", label: "Author", type: "text", required: false },
  ],
  "Mini supermarket": [
    { key: "expiry_date", label: "Expiry date", type: "date", required: false },
  ],
  "Clothing & apparel": [
    { key: "variant", label: "Size / color", type: "text", required: false },
  ],
  "General retail": [],
};
