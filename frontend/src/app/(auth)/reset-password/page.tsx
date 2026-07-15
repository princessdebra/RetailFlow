import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetForm } from "@/components/auth/reset-form";

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Set a new password" subtitle="Choose something you’ll remember">
      <Suspense>
        <ResetForm />
      </Suspense>
    </AuthCard>
  );
}
