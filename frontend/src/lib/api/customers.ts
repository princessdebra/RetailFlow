import { ApiError } from "./client";
import { authedJson } from "./http";
import { salesApi } from "./sales";
import type { Customer, CustomerInput, PurchaseHistoryRow } from "./customer-types";

const USE_MOCKS = (process.env.NEXT_PUBLIC_USE_MOCKS ?? "true") === "true";

function delay<T>(value: T, ms = 280): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

/* ---------------- seed data ---------------- */
function seed(businessId: string): Customer[] {
  const now = new Date().toISOString();
  if (businessId === "biz_meridian") {
    return [
      mkCustomer({ businessId, name: "Daniel Mwangi", phone: "+254712345001", email: "daniel.m@example.com", loyaltyPoints: 128, totalSpent: 1280, visitCount: 14 }),
      mkCustomer({ businessId, name: "Grace Njeri", phone: "+254712345002", email: null, loyaltyPoints: 56, totalSpent: 560, visitCount: 8 }),
      mkCustomer({ businessId, name: "Samuel Osei", phone: "+254712345003", email: "sam.osei@example.com", loyaltyPoints: 340, totalSpent: 3400, visitCount: 31 }),
      mkCustomer({ businessId, name: "Fatima Hassan", phone: "+254712345004", email: null, loyaltyPoints: 22, totalSpent: 220, visitCount: 3 }),
    ];
  }
  if (businessId === "biz_ironworks") {
    return [
      mkCustomer({ businessId, name: "BuildCo Ltd", phone: "+254720100100", email: "orders@buildco.example", loyaltyPoints: 540, totalSpent: 5400, visitCount: 12 }),
      mkCustomer({ businessId, name: "Jane Kamau", phone: "+254720100101", email: null, loyaltyPoints: 120, totalSpent: 1200, visitCount: 5 }),
    ];
  }
  return [];

  function mkCustomer(p: Omit<Customer, "id" | "createdAt">): Customer {
    return { id: `cust_${Math.random().toString(36).slice(2, 8)}`, createdAt: now, ...p };
  }
}

const store = new Map<string, Customer[]>();
function bucket(businessId: string): Customer[] {
  if (!store.has(businessId)) store.set(businessId, seed(businessId));
  return store.get(businessId)!;
}

export const customerApi = {
  async list(businessId: string): Promise<Customer[]> {
    if (USE_MOCKS) return delay([...bucket(businessId)]);
    return authedJson<Customer[]>(`/customers?businessId=${businessId}`);
  },

  async create(businessId: string, input: CustomerInput): Promise<Customer> {
    if (USE_MOCKS) {
      const list = bucket(businessId);
      if (list.some((c) => c.phone === input.phone.trim())) {
        throw new ApiError(409, "A customer with this phone number already exists.");
      }
      const customer: Customer = {
        id: `cust_${Date.now()}`,
        businessId,
        name: input.name,
        phone: input.phone.trim(),
        email: input.email?.trim() || null,
        loyaltyPoints: 0,
        totalSpent: 0,
        visitCount: 0,
        createdAt: new Date().toISOString(),
      };
      list.unshift(customer);
      return delay(customer);
    }
    return authedJson<Customer>(`/customers`, {
      method: "POST",
      body: JSON.stringify({ businessId, ...input }),
    });
  },

  async update(businessId: string, id: string, input: CustomerInput): Promise<Customer> {
    if (USE_MOCKS) {
      const list = bucket(businessId);
      const existing = list.find((c) => c.id === id);
      if (!existing) throw new ApiError(404, "Customer not found.");
      const dup = list.find((c) => c.id !== id && c.phone === input.phone.trim());
      if (dup) throw new ApiError(409, "A customer with this phone number already exists.");
      Object.assign(existing, {
        name: input.name,
        phone: input.phone.trim(),
        email: input.email?.trim() || null,
      });
      return delay({ ...existing });
    }
    return authedJson<Customer>(`/customers/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },

  /** Purchase history derived from the sales store, filtered by customerId. */
  async purchases(businessId: string, customerId: string): Promise<PurchaseHistoryRow[]> {
    if (USE_MOCKS) {
      const sales = await salesApi.listSales(businessId);
      const rows: PurchaseHistoryRow[] = sales
        .filter((s) => s.customerId === customerId)
        .map((s) => ({
          saleId: s.id,
          receiptNo: s.receiptNo,
          total: s.total,
          itemCount: s.lines.reduce((n, l) => n + l.quantity, 0),
          pointsEarned: Math.floor(s.total), // 1 point per currency unit
          createdAt: s.createdAt,
        }));
      return delay(rows);
    }
    return authedJson<PurchaseHistoryRow[]>(
      `/customers/${customerId}/purchases?businessId=${businessId}`
    );
  },

  /** Called after a sale completes — updates the in-memory customer record. */
  recordPurchase(businessId: string, customerId: string, total: number) {
    if (!USE_MOCKS) return;
    const list = bucket(businessId);
    const c = list.find((x) => x.id === customerId);
    if (c) {
      c.totalSpent += total;
      c.loyaltyPoints += Math.floor(total);
      c.visitCount += 1;
    }
  },
};
