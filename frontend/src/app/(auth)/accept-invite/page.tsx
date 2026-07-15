import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { AcceptForm } from "@/components/auth/accept-form";

export default function AcceptInvitePage() {
  return (
    <AuthCard
      title="Accept your invitation"
      subtitle="Set your name and a password to join the team"
    >
      <Suspense>
        <AcceptForm />
      </Suspense>
    </AuthCard>
  );
}
