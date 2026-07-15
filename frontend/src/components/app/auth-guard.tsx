"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { useAuth } from "@/lib/store/auth";
import { useTenant } from "@/lib/store/tenant";
import { canAccess } from "@/lib/access";
import { Button } from "@/components/ui/button";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const session = useAuth((s) => s.session);
  const hydrated = useAuth((s) => s.hydrated);
  const activeBusinessId = useTenant((s) => s.activeBusinessId);
  const setActiveBusiness = useTenant((s) => s.setActiveBusiness);

  React.useEffect(() => {
    if (hydrated && !session) {
      const from = encodeURIComponent(pathname);
      router.replace(`/login?from=${from}`);
    }
  }, [hydrated, session, pathname, router]);

  // Keep the active tenant pinned to one this session can actually access.
  React.useEffect(() => {
    if (session && !session.businessIds.includes(activeBusinessId)) {
      setActiveBusiness(session.user.businessId);
    }
  }, [session, activeBusinessId, setActiveBusiness]);

  // Wait for localStorage to be read before deciding anything.
  if (!hydrated || !session) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg">
        <Loader2 className="size-5 animate-spin text-muted-fg" />
      </div>
    );
  }

  // Authenticated but the role can't reach this path (direct-URL attempt).
  if (!canAccess(session.user.role, pathname)) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg px-4">
        <div className="flex max-w-sm flex-col items-center gap-3 text-center">
          <div className="grid size-12 place-items-center rounded-full bg-surface-2 text-muted-fg">
            <Lock className="size-5" />
          </div>
          <div>
            <p className="text-base font-semibold">You don’t have access to this</p>
            <p className="mt-1 text-sm text-muted-fg">
              Your role doesn’t include this area. Ask an owner or manager if you need it.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/app">Back to dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
