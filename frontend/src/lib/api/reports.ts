import { salesApi } from "./sales";
import { inventoryApi, type StockLevel } from "./inventory";
import { catalogApi } from "./catalog";
import type { Sale } from "./sales-types";
import type {
  DashboardSummary,
  LowStockItem,
  RecentSale,
  SalesPoint,
  StatTrend,
} from "./types";

/* ============================================================
   Report data — computed from real stores, not separate mocks.
   Every number shown in Reports can be traced back to an actual
   sale, ledger transaction, or product record.
   ============================================================ */

export interface SalesReportRow {
  date: string; // ISO date (day)
  revenue: number;
  transactions: number;
  avgOrderValue: number;
}

export interface SalesReport {
  rows: SalesReportRow[];
  totalRevenue: number;
  totalTransactions: number;
  avgOrderValue: number;
}

export interface InventoryReportRow {
  productId: string;
  name: string;
  sku: string;
  category: string;
  onHand: number;
  costPrice: number;
  sellingPrice: number;
  stockValue: number; // onHand × costPrice
  status: "in_stock" | "low" | "out";
}

export interface InventoryReport {
  rows: InventoryReportRow[];
  totalItems: number;
  totalStockValue: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export interface ProfitReportRow {
  date: string;
  revenue: number;
  costOfGoods: number;
  grossProfit: number;
  margin: number; // 0–1
}

export interface ProfitReport {
  rows: ProfitReportRow[];
  totalRevenue: number;
  totalCostOfGoods: number;
  totalGrossProfit: number;
  overallMargin: number;
}

export interface CashierRow {
  cashierId: string;
  cashierName: string;
  salesCount: number;
  totalRevenue: number;
  avgOrderValue: number;
}

export interface CashierReport {
  rows: CashierRow[];
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function groupByDate(sales: Sale[]): Map<string, Sale[]> {
  const map = new Map<string, Sale[]>();
  for (const s of sales) {
    const day = s.createdAt.slice(0, 10);
    const list = map.get(day) ?? [];
    list.push(s);
    map.set(day, list);
  }
  return map;
}

export const reportsApi = {
  async salesReport(businessId: string): Promise<SalesReport> {
    const sales = await salesApi.listSales(businessId);
    const byDate = groupByDate(sales);
    const rows: SalesReportRow[] = [...byDate.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, daySales]) => {
        const revenue = round2(daySales.reduce((s, x) => s + x.total, 0));
        return {
          date,
          revenue,
          transactions: daySales.length,
          avgOrderValue: daySales.length > 0 ? round2(revenue / daySales.length) : 0,
        };
      });

    const totalRevenue = round2(rows.reduce((s, r) => s + r.revenue, 0));
    const totalTransactions = rows.reduce((s, r) => s + r.transactions, 0);

    return {
      rows,
      totalRevenue,
      totalTransactions,
      avgOrderValue: totalTransactions > 0 ? round2(totalRevenue / totalTransactions) : 0,
    };
  },

  async inventoryReport(businessId: string): Promise<InventoryReport> {
    const [levels, categories] = await Promise.all([
      inventoryApi.listStockLevels(businessId),
      catalogApi.listCategories(businessId),
    ]);
    const catMap = new Map(categories.map((c) => [c.id, c.name]));

    const rows: InventoryReportRow[] = levels.map((s) => {
      const out = s.onHand === 0;
      const low = !out && s.onHand <= s.product.reorderLevel;
      return {
        productId: s.product.id,
        name: s.product.name,
        sku: s.product.sku,
        category: s.product.categoryId ? catMap.get(s.product.categoryId) ?? "—" : "Uncategorized",
        onHand: s.onHand,
        costPrice: s.product.costPrice,
        sellingPrice: s.product.sellingPrice,
        stockValue: round2(s.onHand * s.product.costPrice),
        status: out ? "out" : low ? "low" : "in_stock",
      };
    });

    return {
      rows,
      totalItems: rows.reduce((s, r) => s + r.onHand, 0),
      totalStockValue: round2(rows.reduce((s, r) => s + r.stockValue, 0)),
      lowStockCount: rows.filter((r) => r.status === "low").length,
      outOfStockCount: rows.filter((r) => r.status === "out").length,
    };
  },

  async profitReport(businessId: string): Promise<ProfitReport> {
    const [sales, products] = await Promise.all([
      salesApi.listSales(businessId),
      catalogApi.listProducts(businessId),
    ]);
    const costMap = new Map(products.map((p) => [p.id, p.costPrice]));
    const byDate = groupByDate(sales);

    const rows: ProfitReportRow[] = [...byDate.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, daySales]) => {
        const revenue = round2(daySales.reduce((s, x) => s + x.total, 0));
        const costOfGoods = round2(
          daySales.reduce(
            (s, sale) =>
              s +
              sale.lines.reduce(
                (ls, l) => ls + (costMap.get(l.productId) ?? 0) * l.quantity,
                0
              ),
            0
          )
        );
        const grossProfit = round2(revenue - costOfGoods);
        return {
          date,
          revenue,
          costOfGoods,
          grossProfit,
          margin: revenue > 0 ? round2(grossProfit / revenue) : 0,
        };
      });

    const totalRevenue = round2(rows.reduce((s, r) => s + r.revenue, 0));
    const totalCostOfGoods = round2(rows.reduce((s, r) => s + r.costOfGoods, 0));
    const totalGrossProfit = round2(totalRevenue - totalCostOfGoods);

    return {
      rows,
      totalRevenue,
      totalCostOfGoods,
      totalGrossProfit,
      overallMargin: totalRevenue > 0 ? round2(totalGrossProfit / totalRevenue) : 0,
    };
  },

  async cashierReport(businessId: string): Promise<CashierReport> {
    const sales = await salesApi.listSales(businessId);
    const byCashier = new Map<string, { name: string; sales: Sale[] }>();
    for (const s of sales) {
      const entry = byCashier.get(s.cashierId) ?? { name: s.cashierName, sales: [] };
      entry.sales.push(s);
      byCashier.set(s.cashierId, entry);
    }

    const rows: CashierRow[] = [...byCashier.entries()].map(([id, { name, sales: cs }]) => {
      const totalRevenue = round2(cs.reduce((s, x) => s + x.total, 0));
      return {
        cashierId: id,
        cashierName: name,
        salesCount: cs.length,
        totalRevenue,
        avgOrderValue: cs.length > 0 ? round2(totalRevenue / cs.length) : 0,
      };
    });

    return { rows: rows.sort((a, b) => b.totalRevenue - a.totalRevenue) };
  },

  /**
   * The dashboard read model, composed from the same real stores as every
   * other report (there is no single backend dashboard endpoint). Works
   * identically in mock and real mode, since it only calls other api modules.
   */
  async dashboardSummary(businessId: string): Promise<DashboardSummary> {
    const [sales, levels] = await Promise.all([
      salesApi.listSales(businessId),
      inventoryApi.listStockLevels(businessId),
    ]);

    const salesSeries: SalesPoint[] = [...groupByDate(sales).entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, day]) => ({
        date,
        revenue: round2(day.reduce((s, x) => s + x.total, 0)),
        transactions: day.length,
      }));

    const recentSales: RecentSale[] = [...sales]
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 8)
      .map((s) => ({
        id: s.id,
        receiptNo: s.receiptNo,
        customer: s.customerName,
        cashier: s.cashierName,
        total: s.total,
        method: s.tenders.length > 1 ? "split" : s.tenders[0]?.method ?? "cash",
        createdAt: s.createdAt,
      }));

    const lowStock: LowStockItem[] = levels
      .filter((l) => l.onHand <= l.product.reorderLevel)
      .sort((a, b) => a.onHand - b.onHand)
      .slice(0, 8)
      .map((l) => ({
        productId: l.product.id,
        name: l.product.name,
        sku: l.product.sku,
        onHand: l.onHand,
        reorderLevel: l.product.reorderLevel,
      }));

    return { stats: buildStats(salesSeries, levels), salesSeries, recentSales, lowStock };
  },
};

/* ---- dashboard stat cards: headline value, trend vs previous period, spark ---- */
function sum(ns: number[]): number {
  return ns.reduce((a, b) => a + b, 0);
}

/** Signed fraction vs the previous period (0.124 = +12.4%). */
function pctDelta(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 1;
  return round2((current - previous) / previous);
}

function buildStats(series: SalesPoint[], levels: StockLevel[]): StatTrend[] {
  const recent = series.slice(-7);
  const prior = series.slice(-14, -7);
  const revSpark = recent.map((p) => p.revenue);
  const txnSpark = recent.map((p) => p.transactions);

  const totalRevenue = round2(sum(series.map((p) => p.revenue)));
  const totalTxns = sum(series.map((p) => p.transactions));
  const aov = totalTxns > 0 ? round2(totalRevenue / totalTxns) : 0;
  const lowStockCount = levels.filter((l) => l.onHand <= l.product.reorderLevel).length;

  const recentRev = sum(recent.map((p) => p.revenue));
  const priorRev = sum(prior.map((p) => p.revenue));
  const recentTxn = sum(recent.map((p) => p.transactions));
  const priorTxn = sum(prior.map((p) => p.transactions));
  const recentAov = recentTxn > 0 ? recentRev / recentTxn : 0;
  const priorAov = priorTxn > 0 ? priorRev / priorTxn : 0;

  return [
    { label: "Revenue", value: totalRevenue, delta: pctDelta(recentRev, priorRev), spark: revSpark.length ? revSpark : [0], format: "money" },
    { label: "Transactions", value: totalTxns, delta: pctDelta(recentTxn, priorTxn), spark: txnSpark.length ? txnSpark : [0], format: "number" },
    { label: "Avg order value", value: aov, delta: pctDelta(recentAov, priorAov), spark: revSpark.length ? revSpark : [0], format: "money" },
    { label: "Low stock items", value: lowStockCount, delta: 0, spark: [lowStockCount], format: "number" },
  ];
}
