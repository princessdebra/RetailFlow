import type {
  Business,
  DashboardSummary,
  User,
} from "./types";

/* Two tenants so the business switcher and multi-tenancy story are visible
   from day one — a pharmacy and a hardware store, intentionally different. */
export const businesses: Business[] = [
  {
    id: "biz_meridian",
    name: "Meridian Pharmacy",
    type: "Pharmacy",
    currency: "USD",
    taxRate: 0.0,
    logoText: "MP",
  },
  {
    id: "biz_ironworks",
    name: "Ironworks Hardware",
    type: "Hardware store",
    currency: "USD",
    taxRate: 0.16,
    logoText: "IW",
  },
];

export const currentUser: User = {
  id: "usr_001",
  businessId: "biz_meridian",
  name: "Amara Okeke",
  email: "amara@meridianrx.example",
  role: "OWNER",
};

function spark(seed: number): number[] {
  const out: number[] = [];
  let v = seed;
  for (let i = 0; i < 12; i++) {
    v = Math.max(1, v + Math.sin(i * 1.3 + seed) * seed * 0.18);
    out.push(Math.round(v));
  }
  return out;
}

function series(base: number, days = 14) {
  const out = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const wobble = 0.7 + Math.random() * 0.6;
    const revenue = Math.round(base * wobble);
    out.push({
      date: d.toISOString().slice(0, 10),
      revenue,
      transactions: Math.round(revenue / (18 + Math.random() * 10)),
    });
  }
  return out;
}

const dashboards: Record<string, DashboardSummary> = {
  biz_meridian: {
    stats: [
      { label: "Revenue today", value: 4218.5, delta: 0.124, spark: spark(40), format: "money" },
      { label: "Transactions", value: 187, delta: 0.061, spark: spark(16), format: "number" },
      { label: "Low stock items", value: 9, delta: -0.18, spark: spark(8), format: "number" },
      { label: "Avg. order value", value: 22.56, delta: 0.034, spark: spark(20), format: "money" },
    ],
    salesSeries: series(3900),
    recentSales: [
      { id: "s1", receiptNo: "R-10472", customer: "Walk-in", cashier: "Joy A.", total: 34.9, method: "card", createdAt: minsAgo(3) },
      { id: "s2", receiptNo: "R-10471", customer: "Daniel M.", cashier: "Joy A.", total: 128.0, method: "split", createdAt: minsAgo(11) },
      { id: "s3", receiptNo: "R-10470", customer: "Walk-in", cashier: "Peter K.", total: 9.5, method: "cash", createdAt: minsAgo(26) },
      { id: "s4", receiptNo: "R-10469", customer: "Grace N.", cashier: "Joy A.", total: 56.25, method: "mobile", createdAt: minsAgo(48) },
      { id: "s5", receiptNo: "R-10468", customer: "Walk-in", cashier: "Peter K.", total: 18.0, method: "cash", createdAt: minsAgo(72) },
    ],
    lowStock: [
      { productId: "p1", name: "Paracetamol 500mg (100ct)", sku: "MED-PARA-500", onHand: 6, reorderLevel: 20 },
      { productId: "p2", name: "Amoxicillin 250mg", sku: "MED-AMOX-250", onHand: 3, reorderLevel: 15 },
      { productId: "p3", name: "Surgical mask (50 box)", sku: "PPE-MASK-50", onHand: 0, reorderLevel: 10 },
      { productId: "p4", name: "Vitamin C 1000mg", sku: "SUP-VITC-1K", onHand: 12, reorderLevel: 25 },
    ],
  },
  biz_ironworks: {
    stats: [
      { label: "Revenue today", value: 7860.0, delta: -0.043, spark: spark(70), format: "money" },
      { label: "Transactions", value: 94, delta: 0.02, spark: spark(10), format: "number" },
      { label: "Low stock items", value: 14, delta: 0.27, spark: spark(12), format: "number" },
      { label: "Avg. order value", value: 83.6, delta: 0.09, spark: spark(60), format: "money" },
    ],
    salesSeries: series(7200),
    recentSales: [
      { id: "h1", receiptNo: "R-2231", customer: "BuildCo Ltd", cashier: "Sam O.", total: 540.0, method: "transfer", createdAt: minsAgo(6) },
      { id: "h2", receiptNo: "R-2230", customer: "Walk-in", cashier: "Sam O.", total: 32.5, method: "cash", createdAt: minsAgo(19) },
      { id: "h3", receiptNo: "R-2229", customer: "Walk-in", cashier: "Lydia T.", total: 119.99, method: "card", createdAt: minsAgo(40) },
    ],
    lowStock: [
      { productId: "h_p1", name: 'Galvanized screws 2" (box)', sku: "FAS-SCRW-2G", onHand: 4, reorderLevel: 30 },
      { productId: "h_p2", name: "PVC pipe 4in x 3m", sku: "PLM-PVC-4-3", onHand: 0, reorderLevel: 12 },
      { productId: "h_p3", name: "Acrylic paint white 4L", sku: "PNT-ACR-WHT-4", onHand: 7, reorderLevel: 20 },
    ],
  },
};

function minsAgo(m: number) {
  return new Date(Date.now() - m * 60000).toISOString();
}

const EMPTY_SUMMARY: DashboardSummary = {
  stats: [
    { label: "Revenue today", value: 0, delta: 0, spark: [0, 0, 0, 0, 0, 0], format: "money" },
    { label: "Transactions", value: 0, delta: 0, spark: [0, 0, 0, 0, 0, 0], format: "number" },
    { label: "Low stock items", value: 0, delta: 0, spark: [0, 0, 0, 0, 0, 0], format: "number" },
    { label: "Avg. order value", value: 0, delta: 0, spark: [0, 0, 0, 0, 0, 0], format: "money" },
  ],
  salesSeries: [],
  recentSales: [],
  lowStock: [],
};

export function dashboardFor(businessId: string): DashboardSummary {
  // Seeded demo businesses have data; anything created at runtime starts empty.
  return dashboards[businessId] ?? EMPTY_SUMMARY;
}
