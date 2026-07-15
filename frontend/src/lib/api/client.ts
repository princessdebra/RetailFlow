import {
  type Business,
  type BusinessInput,
  type DashboardSummary,
  type User,
} from "./types";
import { businesses, currentUser, dashboardFor } from "./mock-data";
import { useWorkspace } from "@/lib/store/workspace";
import { ApiError, authedJson } from "./http";
import { reportsApi } from "./reports";

/* ============================================================
   The ONLY place the UI reaches for top-level data.

   USE_MOCKS = true  → resolves against in-memory fixtures (default;
                       the frontend runs fully standalone, no backend).
   USE_MOCKS = false → each function fetches `${API_BASE}/api/v1/...`
                       through authedJson (Bearer token attached) and
                       validates the JSON with the same zod schema.
   No screen changes either way.
   ============================================================ */
const USE_MOCKS = (process.env.NEXT_PUBLIC_USE_MOCKS ?? "true") === "true";

/** ApiError now lives in http.ts; re-exported here so existing imports
 *  (`import { ApiError } from "./client"`) keep working unchanged. */
export { ApiError };

/** Simulate network latency so loading states are exercised in dev (mock mode). */
function delay<T>(value: T, ms = 350): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

async function real<T>(path: string, schema: { parse: (d: unknown) => T }): Promise<T> {
  return schema.parse(await authedJson<unknown>(path));
}

export const api = {
  async getCurrentUser(): Promise<User> {
    if (USE_MOCKS) return delay(currentUser, 150);
    return real("/auth/me", { parse: (d) => d as User });
  },

  async listBusinesses(): Promise<Business[]> {
    if (USE_MOCKS) return delay(businesses, 150);
    return real("/businesses", { parse: (d) => d as Business[] });
  },

  async getDashboardSummary(businessId: string): Promise<DashboardSummary> {
    if (USE_MOCKS) return delay(dashboardFor(businessId));
    // The backend has no single /reports/dashboard endpoint — the summary is
    // composed on the client from the real sales/stock/product data, exactly
    // as the mock dashboard is. Keeps presentation logic on the frontend.
    return reportsApi.dashboardSummary(businessId);
  },

  /** Edits Business Profile fields. Mock mode stores the patch as an
   *  override applied on top of the seeded/created business record. */
  async updateBusiness(id: string, input: BusinessInput): Promise<Business> {
    if (USE_MOCKS) {
      useWorkspace.getState().setBusinessOverride(id, input);
      const base =
        businesses.find((b) => b.id === id) ??
        useWorkspace.getState().createdBusinesses.find((b) => b.id === id);
      const merged: Business = { ...(base as Business), ...input, id };
      return delay(merged, 300);
    }
    return authedJson<Business>(`/businesses/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },
};
