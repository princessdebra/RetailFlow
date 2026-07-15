"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { useAuth } from "@/lib/store/auth";
import { useTenant } from "@/lib/store/tenant";
import { useWorkspace } from "@/lib/store/workspace";

/** The signed-in user comes from the session, not a network call. */
export function useCurrentUser() {
  const user = useAuth((s) => s.session?.user ?? null);
  return { data: user };
}

/** Seeded businesses + any created via onboarding, with Settings overrides
 *  applied on top, narrowed to this session. */
export function useBusinesses() {
  const ids = useAuth((s) => s.session?.businessIds ?? []);
  const created = useWorkspace((s) => s.createdBusinesses);
  const overrides = useWorkspace((s) => s.businessOverrides);
  const q = useQuery({
    queryKey: ["businesses"],
    queryFn: () => api.listBusinesses(),
    enabled: ids.length > 0,
  });

  const merged = [...(q.data ?? []), ...created]
    .filter((b, i, arr) => arr.findIndex((x) => x.id === b.id) === i)
    .filter((b) => ids.includes(b.id))
    .map((b) => ({ ...b, ...overrides[b.id] }));

  return { ...q, data: ids.length ? merged : undefined };
}

export function useActiveBusiness() {
  const activeId = useTenant((s) => s.activeBusinessId);
  const q = useBusinesses();
  return {
    ...q,
    business: q.data?.find((b) => b.id === activeId) ?? q.data?.[0],
  };
}
