import { AuthCard } from "@/components/auth/auth-card";
import { ForgotForm } from "@/components/auth/forgot-form";

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Reset your password"
      subtitle="We’ll email you a link to set a new one"
    >
      <ForgotForm />
    </AuthCard>
  );
}
