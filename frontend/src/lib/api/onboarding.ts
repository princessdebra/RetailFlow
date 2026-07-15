import { authedJson } from "./http";
import type { Business, Role, User } from "./types";
import { monogram } from "@/lib/constants";

const USE_MOCKS = (process.env.NEXT_PUBLIC_USE_MOCKS ?? "true") === "true";

export interface RegisterPayload {
  owner: { name: string; email: string; password: string };
  business: { name: string; type: string; currency: string; taxRate: number };
  invites: { email: string; role: Role }[];
}

export interface RegisterResult {
  accessToken: string;
  user: User;
  businessIds: string[];
  business: Business;
  invites: { email: string; role: Role }[];
}

function delay<T>(value: T, ms = 600): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

export const onboardingApi = {
  async register(payload: RegisterPayload): Promise<RegisterResult> {
    if (USE_MOCKS) {
      const id = `biz_${Date.now()}`;
      const business: Business = {
        id,
        name: payload.business.name,
        type: payload.business.type,
        currency: payload.business.currency,
        taxRate: payload.business.taxRate,
        logoText: monogram(payload.business.name),
      };
      const user: User = {
        id: `usr_${Date.now()}`,
        businessId: id,
        name: payload.owner.name,
        email: payload.owner.email,
        role: "OWNER",
      };
      return delay({
        accessToken: `mock.${user.id}.${Date.now()}`,
        user,
        businessIds: [id],
        business,
        invites: payload.invites,
      });
    }
    return authedJson<RegisterResult>(`/auth/register`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
