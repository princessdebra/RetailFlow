"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/store/auth";

export function AuthShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const session = useAuth((s) => s.session);
  const hydrated = useAuth((s) => s.hydrated);

  React.useEffect(() => {
    if (hydrated && session) router.replace("/app");
  }, [hydrated, session, router]);

  // Don't flash the login form to someone already signed in.
  if (hydrated && session) return null;

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-bg px-4 py-10">
      {/* ambient brand wash, kept faint */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.6]"
        style={{
          background:
            "radial-gradient(60rem 40rem at 50% -10%, hsl(var(--brand) / 0.10), transparent 70%)",
        }}
      />
      <div className="relative w-full max-w-[400px]">{children}</div>
    </main>
  );
}
