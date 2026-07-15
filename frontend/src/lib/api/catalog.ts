import { ApiError } from "./client";
import { authedJson } from "./http";
import type { Category, Product, ProductInput } from "./catalog-types";
import { attributeSchemaFor } from "./attribute-schemas";

/* ============================================================
   Catalog: categories (one level of nesting) + products. Mirrors:
     GET    /categories
     POST   /categories
     GET    /products            (?categoryId & ?status & ?q & pagination)
     POST   /products
     PUT    /products/{id}
     DELETE /products/{id}        (soft archive)
   ============================================================ */

const USE_MOCKS = (process.env.NEXT_PUBLIC_USE_MOCKS ?? "true") === "true";

function delay<T>(value: T, ms = 280): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

/* ---------------- seed data ---------------- */
function seedCategories(businessId: string): Category[] {
  if (businessId === "biz_meridian") {
    return [
      { id: "c_meds", businessId, name: "Medicines", parentId: null },
      { id: "c_meds_pain", businessId, name: "Pain relief", parentId: "c_meds" },
      { id: "c_meds_antibio", businessId, name: "Antibiotics", parentId: "c_meds" },
      { id: "c_ppe", businessId, name: "Personal protective equipment", parentId: null },
      { id: "c_sup", businessId, name: "Supplements", parentId: null },
    ];
  }
  if (businessId === "biz_ironworks") {
    return [
      { id: "c_fast", businessId, name: "Fasteners", parentId: null },
      { id: "c_plumb", businessId, name: "Plumbing", parentId: null },
      { id: "c_plumb_pipe", businessId, name: "Pipes & fittings", parentId: "c_plumb" },
      { id: "c_paint", businessId, name: "Paint & finishes", parentId: null },
    ];
  }
  return [];
}

function seedProducts(businessId: string): Product[] {
  const now = new Date().toISOString();
  if (businessId === "biz_meridian") {
    return [
      mkProduct({ businessId, sku: "MED-PARA-500", barcode: "6001234500017", name: "Paracetamol 500mg (100ct)", categoryId: "c_meds_pain", costPrice: 3.2, sellingPrice: 5.5, reorderLevel: 20, onHand: 6, attributes: { expiry_date: "2026-11-30", batch_no: "PB-2291" }, icon: "pill" }),
      mkProduct({ businessId, sku: "MED-AMOX-250", barcode: "6001234500024", name: "Amoxicillin 250mg", categoryId: "c_meds_antibio", costPrice: 4.1, sellingPrice: 7.0, reorderLevel: 15, onHand: 3, attributes: { expiry_date: "2026-08-15", batch_no: "AX-1187" }, icon: "pill" }),
      mkProduct({ businessId, sku: "PPE-MASK-50", barcode: "6001234500031", name: "Surgical mask (50 box)", categoryId: "c_ppe", costPrice: 2.5, sellingPrice: 4.0, reorderLevel: 10, onHand: 0, attributes: { expiry_date: "2028-01-01" }, icon: "shield" }),
      mkProduct({ businessId, sku: "SUP-VITC-1K", barcode: "6001234500048", name: "Vitamin C 1000mg", categoryId: "c_sup", costPrice: 5.0, sellingPrice: 8.5, reorderLevel: 25, onHand: 12, attributes: { expiry_date: "2027-03-01" }, icon: "citrus" }),
      mkProduct({ businessId, sku: "MED-IBU-200", barcode: "6001234500055", name: "Ibuprofen 200mg", categoryId: "c_meds_pain", costPrice: 2.8, sellingPrice: 4.8, reorderLevel: 20, onHand: 44, attributes: { expiry_date: "2027-06-30" }, icon: "pill" }),
      mkProduct({ businessId, sku: "MED-COUGH-100", name: "Cough syrup 100ml", categoryId: "c_meds", costPrice: 3.6, sellingPrice: 6.0, reorderLevel: 12, onHand: 18, attributes: { expiry_date: "2026-12-01" }, icon: "flask" }),
      mkProduct({ businessId, sku: "PPE-GLOVE-100", name: "Nitrile gloves (100 box)", categoryId: "c_ppe", costPrice: 6.0, sellingPrice: 9.5, reorderLevel: 8, onHand: 21, attributes: {}, icon: "hand", status: "archived" }),
    ];
  }
  if (businessId === "biz_ironworks") {
    return [
      mkProduct({ businessId, sku: "FAS-SCRW-2G", barcode: "8901234500017", name: 'Galvanized screws 2" (box)', categoryId: "c_fast", costPrice: 4.0, sellingPrice: 7.5, reorderLevel: 30, onHand: 4, attributes: { variant: "2 inch" }, icon: "wrench" }),
      mkProduct({ businessId, sku: "PLM-PVC-4-3", barcode: "8901234500024", name: "PVC pipe 4in x 3m", categoryId: "c_plumb_pipe", costPrice: 8.0, sellingPrice: 13.0, reorderLevel: 12, onHand: 0, attributes: { variant: "4in x 3m" }, icon: "droplet" }),
      mkProduct({ businessId, sku: "PNT-ACR-WHT-4", barcode: "8901234500031", name: "Acrylic paint white 4L", categoryId: "c_paint", costPrice: 14.0, sellingPrice: 22.0, reorderLevel: 20, onHand: 7, attributes: {}, icon: "paintbrush" }),
      mkProduct({ businessId, sku: "FAS-BOLT-M8", name: "Hex bolt M8 (box of 50)", categoryId: "c_fast", costPrice: 6.5, sellingPrice: 11.0, reorderLevel: 15, onHand: 38, attributes: { variant: "M8" }, icon: "wrench" }),
      mkProduct({ businessId, sku: "PLM-VALVE-1", name: "Ball valve 1in", categoryId: "c_plumb", costPrice: 9.0, sellingPrice: 15.5, reorderLevel: 10, onHand: 14, attributes: { serial_no: "" }, icon: "droplet" }),
    ];
  }
  return [];

  function mkProduct(p: {
    businessId: string;
    sku: string;
    barcode?: string;
    name: string;
    categoryId: string | null;
    costPrice: number;
    sellingPrice: number;
    reorderLevel: number;
    onHand: number;
    attributes: Record<string, string>;
    icon: string;
    status?: "active" | "archived";
  }): Product {
    return {
      id: `p_${p.sku}`,
      businessId: p.businessId,
      sku: p.sku,
      barcode: p.barcode ?? null,
      name: p.name,
      categoryId: p.categoryId,
      costPrice: p.costPrice,
      sellingPrice: p.sellingPrice,
      reorderLevel: p.reorderLevel,
      onHand: p.onHand,
      attributes: p.attributes,
      status: p.status ?? "active",
      icon: p.icon,
      createdAt: now,
    };
  }
}

/* ---------------- session-lifetime mock store ---------------- */
const catStore = new Map<string, Category[]>();
const prodStore = new Map<string, Product[]>();

function categories(businessId: string): Category[] {
  if (!catStore.has(businessId)) catStore.set(businessId, seedCategories(businessId));
  return catStore.get(businessId)!;
}
function products(businessId: string): Product[] {
  if (!prodStore.has(businessId)) prodStore.set(businessId, seedProducts(businessId));
  return prodStore.get(businessId)!;
}

function newProductId() {
  return `p_${Math.random().toString(36).slice(2, 10)}`;
}

export const catalogApi = {
  async listCategories(businessId: string): Promise<Category[]> {
    if (USE_MOCKS) return delay([...categories(businessId)]);
    return authedJson<Category[]>(`/categories?businessId=${businessId}`);
  },

  async createCategory(businessId: string, name: string, parentId: string | null): Promise<Category> {
    if (USE_MOCKS) {
      const list = categories(businessId);
      if (list.some((c) => c.name.toLowerCase() === name.toLowerCase() && c.parentId === parentId)) {
        throw new ApiError(409, "A category with that name already exists here.");
      }
      const cat: Category = { id: `c_${Date.now()}`, businessId, name, parentId };
      list.push(cat);
      return delay(cat);
    }
    return authedJson<Category>(`/categories`, {
      method: "POST",
      body: JSON.stringify({ businessId, name, parentId }),
    });
  },

  async listProducts(businessId: string): Promise<Product[]> {
    if (USE_MOCKS) return delay([...products(businessId)]);
    return authedJson<Product[]>(`/products?businessId=${businessId}`);
  },

  async createProduct(businessId: string, input: ProductInput): Promise<Product> {
    if (USE_MOCKS) {
      const list = products(businessId);
      if (list.some((p) => p.sku.toLowerCase() === input.sku.toLowerCase() && p.status === "active")) {
        throw new ApiError(409, "A product with this SKU already exists.");
      }
      const product: Product = {
        id: newProductId(),
        businessId,
        sku: input.sku,
        barcode: input.barcode || null,
        name: input.name,
        categoryId: input.categoryId,
        costPrice: input.costPrice,
        sellingPrice: input.sellingPrice,
        reorderLevel: input.reorderLevel,
        onHand: 0,
        attributes: input.attributes,
        status: "active",
        icon: "package",
        createdAt: new Date().toISOString(),
      };
      list.unshift(product);
      return delay(product);
    }
    return authedJson<Product>(`/products`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateProduct(businessId: string, id: string, input: ProductInput): Promise<Product> {
    if (USE_MOCKS) {
      const list = products(businessId);
      const existing = list.find((p) => p.id === id);
      if (!existing) throw new ApiError(404, "Product not found.");
      const dup = list.find(
        (p) => p.id !== id && p.sku.toLowerCase() === input.sku.toLowerCase() && p.status === "active"
      );
      if (dup) throw new ApiError(409, "A product with this SKU already exists.");
      Object.assign(existing, {
        sku: input.sku,
        barcode: input.barcode || null,
        name: input.name,
        categoryId: input.categoryId,
        costPrice: input.costPrice,
        sellingPrice: input.sellingPrice,
        reorderLevel: input.reorderLevel,
        attributes: input.attributes,
      });
      return delay({ ...existing });
    }
    return authedJson<Product>(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },

  /** Soft archive — never a hard delete once a product may have sales history. */
  async archiveProduct(businessId: string, id: string): Promise<Product> {
    if (USE_MOCKS) {
      const existing = products(businessId).find((p) => p.id === id);
      if (!existing) throw new ApiError(404, "Product not found.");
      existing.status = "archived";
      return delay({ ...existing });
    }
    return authedJson<Product>(`/products/${id}`, { method: "DELETE" });
  },

  async restoreProduct(businessId: string, id: string): Promise<Product> {
    if (USE_MOCKS) {
      const existing = products(businessId).find((p) => p.id === id);
      if (!existing) throw new ApiError(404, "Product not found.");
      existing.status = "active";
      return delay({ ...existing });
    }
    return authedJson<Product>(`/products/${id}/restore`, { method: "POST" });
  },

  attributeSchema: attributeSchemaFor,
};
