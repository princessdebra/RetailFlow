import Link from "next/link";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";

export default function OnboardingPage() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center overflow-hidden bg-bg px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.6]"
        style={{
          background:
            "radial-gradient(60rem 40rem at 50% -10%, hsl(var(--brand) / 0.10), transparent 70%)",
        }}
      />
      <Link href="/" className="relative mb-8 flex items-center gap-2">
        <div className="grid size-8 place-items-center rounded-md bg-brand text-brand-fg">
          <span className="text-sm font-bold">R</span>
        </div>
        <span className="text-sm font-semibold tracking-tight">RetailFlow</span>
      </Link>
      <div className="relative flex flex-1 items-start justify-center">
        <OnboardingWizard />
      </div>
    </main>
  );
}
