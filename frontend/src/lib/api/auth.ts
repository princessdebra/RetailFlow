import { ApiError } from "./client";
import { authedFetch, authedJson } from "./http";
import type { Role, User } from "./types";

/* ============================================================
   Auth surface. Mirrors the real endpoints:
     POST /auth/login            → { accessToken, user, businessIds }
     POST /auth/forgot-password  → 202 (never reveals if the email exists)
     POST /auth/reset-password   → { ok }
   Mock branch validates against in-memory identities. Swapping to the
   real backend is the same one-flag change as the rest of the client.
   ============================================================ */

const USE_MOCKS = (process.env.NEXT_PUBLIC_USE_MOCKS ?? "true") === "true";

/** Demo password shared by every seeded account. Real auth never does this. */
export const DEMO_PASSWORD = "demo1234";

interface Identity {
  user: User;
  password: string;
  /** Businesses this login can access (drives the switcher). */
  businessIds: string[];
}

const identities: Identity[] = [
  {
    password: DEMO_PASSWORD,
    businessIds: ["biz_meridian", "biz_ironworks"], // owner of both → shows the switcher
    user: { id: "usr_001", businessId: "biz_meridian", name: "Amara Okeke", email: "amara@meridianrx.example", role: "OWNER" },
  },
  {
    password: DEMO_PASSWORD,
    businessIds: ["biz_meridian"],
    user: { id: "usr_002", businessId: "biz_meridian", name: "Grace Njoroge", email: "grace@meridianrx.example", role: "MANAGER" },
  },
  {
    password: DEMO_PASSWORD,
    businessIds: ["biz_meridian"],
    user: { id: "usr_003", businessId: "biz_meridian", name: "Joy Adeyemi", email: "joy@meridianrx.example", role: "CASHIER" },
  },
  {
    password: DEMO_PASSWORD,
    businessIds: ["biz_meridian"],
    user: { id: "usr_004", businessId: "biz_meridian", name: "Peter Kamau", email: "peter@meridianrx.example", role: "INVENTORY_CLERK" },
  },
  {
    password: DEMO_PASSWORD,
    businessIds: ["biz_ironworks"],
    user: { id: "usr_010", businessId: "biz_ironworks", name: "Sam Otieno", email: "sam@ironworks.example", role: "OWNER" },
  },
];

export interface LoginResult {
  accessToken: string;
  user: User;
  businessIds: string[];
}

export interface DemoAccount {
  email: string;
  name: string;
  role: Role;
}

function delay<T>(value: T, ms = 450): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

export const authApi = {
  async login(email: string, password: string): Promise<LoginResult> {
    if (USE_MOCKS) {
      const match = identities.find(
        (i) => i.user.email.toLowerCase() === email.trim().toLowerCase()
      );
      if (!match || match.password !== password) {
        await delay(null, 450);
        throw new ApiError(401, "That email and password don’t match an account.");
      }
      return delay({
        accessToken: `mock.${match.user.id}.${Date.now()}`,
        user: match.user,
        businessIds: match.businessIds,
      });
    }
    return authedJson<LoginResult>(`/auth/login`, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  /** Always resolves — never leak whether an address is registered. */
  async forgotPassword(email: string): Promise<{ devToken?: string }> {
    if (USE_MOCKS) {
      const exists = identities.some(
        (i) => i.user.email.toLowerCase() === email.trim().toLowerCase()
      );
      // In real life the token is emailed. For the demo we surface it so the
      // reset flow can be walked end-to-end without a mail server.
      return delay({ devToken: exists ? `reset.${Date.now()}` : undefined });
    }
    // Fire-and-forget: the response is intentionally identical whether or not
    // the email exists, so there's nothing to branch on.
    await authedFetch(`/auth/forgot-password`, {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    return {};
  },

  async resetPassword(token: string, newPassword: string): Promise<{ ok: true }> {
    if (USE_MOCKS) {
      if (!token.startsWith("reset.")) {
        throw new ApiError(400, "This reset link is invalid or has expired.");
      }
      return delay({ ok: true });
    }
    return authedJson<{ ok: true }>(`/auth/reset-password`, {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
    });
  },

  /**
   * An invited employee accepts their invite: sets their name + password via
   * the one-time token, and gets logged straight in (same shape as login).
   */
  async acceptInvite(token: string, name: string, password: string): Promise<LoginResult> {
    if (USE_MOCKS) {
      let decoded: { businessId: string; email: string; role: Role } | null = null;
      if (token.startsWith("invite.")) {
        try {
          decoded = JSON.parse(atob(token.slice("invite.".length)));
        } catch {
          decoded = null;
        }
      }
      if (!decoded) {
        await delay(null, 450);
        throw new ApiError(400, "This invite link is invalid or has expired.");
      }
      const user: User = {
        id: `usr_${Date.now()}`,
        businessId: decoded.businessId,
        name,
        email: decoded.email,
        role: decoded.role,
      };
      return delay({
        accessToken: `mock.${user.id}.${Date.now()}`,
        user,
        businessIds: [decoded.businessId],
      });
    }
    return authedJson<LoginResult>(`/auth/accept-invite`, {
      method: "POST",
      body: JSON.stringify({ token, name, password }),
    });
  },

  /** Demo-only: the accounts shown as quick-fill chips on the login screen. */
  demoAccounts(): DemoAccount[] {
    return identities.map((i) => ({
      email: i.user.email,
      name: i.user.name,
      role: i.user.role,
    }));
  },
};
