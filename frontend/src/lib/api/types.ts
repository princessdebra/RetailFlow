import { z } from "zod";

/* ============================================================
   API contract (zod) — single source of truth for the frontend.
   When the Spring Boot backend is built, its DTOs must satisfy
   these shapes. The same schemas validate responses at runtime.
   ============================================================ */

export const roleSchema = z.enum(["OWNER", "MANAGER", "CASHIER", "INVENTORY_CLERK"]);
export type Role = z.infer<typeof roleSchema>;

export const businessSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(), // pharmacy, hardware, electronics, ...
  currency: z.string(), // ISO 4217
  taxRate: z.number(), // 0.16 = 16%
  logoText: z.string(), // 2-letter monogram until logo upload exists
});
export type Business = z.infer<typeof businessSchema>;

export const businessInputSchema = z.object({
  name: z.string().min(1, "Business name is required"),
  type: z.string().min(1, "Pick an industry"),
  currency: z.string().min(1, "Pick a currency"),
  taxRate: z.coerce.number().min(0, "0 or more").max(100, "Must be 100 or less"),
  logoText: z
    .string()
    .min(1, "Pick a 1-2 letter monogram")
    .max(2, "2 letters max")
    .transform((s) => s.toUpperCase()),
});
export type BusinessInput = z.infer<typeof businessInputSchema>;

export const userSchema = z.object({
  id: z.string(),
  businessId: z.string(),
  name: z.string(),
  email: z.string().email(),
  role: roleSchema,
});
export type User = z.infer<typeof userSchema>;

/* ---- Dashboard DTOs (read models the reporting endpoints will return) ---- */
export const statTrendSchema = z.object({
  label: z.string(),
  value: z.number(),
  /** signed fraction vs previous period, e.g. 0.124 = +12.4% */
  delta: z.number(),
  /** small series for the sparkline */
  spark: z.array(z.number()),
  format: z.enum(["money", "number"]),
});
export type StatTrend = z.infer<typeof statTrendSchema>;

export const salesPointSchema = z.object({
  date: z.string(), // ISO date
  revenue: z.number(),
  transactions: z.number(),
});
export type SalesPoint = z.infer<typeof salesPointSchema>;

export const recentSaleSchema = z.object({
  id: z.string(),
  receiptNo: z.string(),
  customer: z.string().nullable(),
  cashier: z.string(),
  total: z.number(),
  method: z.enum(["cash", "card", "mobile", "transfer", "split"]),
  createdAt: z.string(),
});
export type RecentSale = z.infer<typeof recentSaleSchema>;

export const lowStockSchema = z.object({
  productId: z.string(),
  name: z.string(),
  sku: z.string(),
  onHand: z.number(),
  reorderLevel: z.number(),
});
export type LowStockItem = z.infer<typeof lowStockSchema>;

export const dashboardSummarySchema = z.object({
  stats: z.array(statTrendSchema),
  salesSeries: z.array(salesPointSchema),
  recentSales: z.array(recentSaleSchema),
  lowStock: z.array(lowStockSchema),
});
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
