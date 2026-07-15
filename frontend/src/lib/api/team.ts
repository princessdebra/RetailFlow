import { ApiError } from "./client";
import { authedJson } from "./http";
import type { Role } from "./types";
import { useAuth } from "@/lib/store/auth";

/* ============================================================
   Team / employees. An invited person and an active member are the
   same record at different statuses, which keeps the list and its
   actions simple. Mirrors the future endpoints:
     GET    /businesses/{id}/employees
     POST   /businesses/{id}/employees        (invite)
     PATCH  /businesses/{id}/employees/{eid}   (role / status)
   ============================================================ */

export type EmployeeStatus = "active" | "invited" | "inactive";

export interface Employee {
  id: string;
  businessId: string;
  name: string | null; // null until an invite is accepted
  email: string;
  role: Role;
  status: EmployeeStatus;
  invitedAt: string;
  /**
   * One-time acceptance token, present ONLY on the response to a fresh invite
   * (dev: no email is sent, so the owner shares the accept link manually).
   * The owner builds `/accept-invite?token=<acceptToken>` from it.
   */
  acceptToken?: string | null;
}

const USE_MOCKS = (process.env.NEXT_PUBLIC_USE_MOCKS ?? "true") === "true";

function emp(p: Partial<Employee> & Pick<Employee, "id" | "businessId" | "email" | "role" | "status">): Employee {
  return { name: null, invitedAt: new Date().toISOString(), ...p };
}

function seed(businessId: string): Employee[] {
  if (businessId === "biz_meridian") {
    return [
      emp({ id: "usr_001", businessId, name: "Amara Okeke", email: "amara@meridianrx.example", role: "OWNER", status: "active" }),
      emp({ id: "usr_002", businessId, name: "Grace Njoroge", email: "grace@meridianrx.example", role: "MANAGER", status: "active" }),
      emp({ id: "usr_003", businessId, name: "Joy Adeyemi", email: "joy@meridianrx.example", role: "CASHIER", status: "active" }),
      emp({ id: "usr_004", businessId, name: "Peter Kamau", email: "peter@meridianrx.example", role: "INVENTORY_CLERK", status: "active" }),
      emp({ id: "inv_001", businessId, email: "nurse.bana@meridianrx.example", role: "CASHIER", status: "invited" }),
    ];
  }
  if (businessId === "biz_ironworks") {
    return [
      emp({ id: "usr_010", businessId, name: "Sam Otieno", email: "sam@ironworks.example", role: "OWNER", status: "active" }),
      emp({ id: "usr_011", businessId, name: "Lydia Tembo", email: "lydia@ironworks.example", role: "CASHIER", status: "active" }),
    ];
  }
  // A business created via onboarding: seed it with its owner so they appear
  // in their own team list (and survive a refresh, since the session persists).
  const session = useAuth.getState().session;
  if (session && session.user.businessId === businessId) {
    const u = session.user;
    return [emp({ id: u.id, businessId, name: u.name, email: u.email, role: u.role, status: "active" })];
  }
  return [];
}

/** Session-lifetime mock store, lazily seeded per business. */
const store = new Map<string, Employee[]>();
function bucket(businessId: string): Employee[] {
  if (!store.has(businessId)) store.set(businessId, seed(businessId));
  return store.get(businessId)!;
}

function delay<T>(value: T, ms = 300): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

export const teamApi = {
  async list(businessId: string): Promise<Employee[]> {
    if (USE_MOCKS) return delay([...bucket(businessId)]);
    return authedJson<Employee[]>(`/businesses/${businessId}/employees`);
  },

  async invite(businessId: string, email: string, role: Role): Promise<Employee> {
    if (USE_MOCKS) {
      const list = bucket(businessId);
      if (list.some((e) => e.email.toLowerCase() === email.toLowerCase())) {
        throw new ApiError(409, "That email is already on the team.");
      }
      const member = emp({
        id: `inv_${Date.now()}`,
        businessId,
        email,
        role,
        status: "invited",
      });
      // Mock acceptance token: encodes who the invite is for so the mock
      // accept-invite flow can build a matching session (no backend involved).
      member.acceptToken = "invite." + btoa(JSON.stringify({ businessId, email, role }));
      list.push(member);
      return delay(member);
    }
    return authedJson<Employee>(`/businesses/${businessId}/employees`, {
      method: "POST",
      body: JSON.stringify({ email, role }),
    });
  },

  async update(
    businessId: string,
    id: string,
    patch: { role?: Role; status?: EmployeeStatus }
  ): Promise<Employee> {
    if (USE_MOCKS) {
      const list = bucket(businessId);
      const m = list.find((e) => e.id === id);
      if (!m) throw new ApiError(404, "Member not found.");
      Object.assign(m, patch);
      return delay({ ...m });
    }
    return authedJson<Employee>(`/businesses/${businessId}/employees/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },
};
