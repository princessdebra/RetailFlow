"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, TriangleAlert } from "lucide-react";
import { authApi, DEMO_PASSWORD } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/store/auth";
import { useTenant } from "@/lib/store/tenant";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput, Label, FieldError } from "@/components/ui/input";

const schema = z.object({
  email: z.string().min(1, "Enter your email").email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof schema>;

const ROLE_LABEL: Record<string, string> = {
  OWNER: "Owner",
  MANAGER: "Manager",
  CASHIER: "Cashier",
  INVENTORY_CLERK: "Clerk",
};

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get("from") || "/app";
  const signIn = useAuth((s) => s.signIn);
  const setActiveBusiness = useTenant((s) => s.setActiveBusiness);
  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function signInWith(email: string, password: string) {
    setFormError(null);
    try {
      const result = await authApi.login(email, password);
      signIn({
        accessToken: result.accessToken,
        user: result.user,
        businessIds: result.businessIds,
      });
      setActiveBusiness(result.user.businessId);
      router.replace(from);
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Something went wrong. Try again."
      );
    }
  }

  const onSubmit = (v: Values) => signInWith(v.email, v.password);

  const demos = authApi.demoAccounts();

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {formError && (
          <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@business.com"
            invalid={!!errors.email}
            {...register("email")}
          />
          <FieldError>{errors.email?.message}</FieldError>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-brand hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="••••••••"
            invalid={!!errors.password}
            {...register("password")}
          />
          <FieldError>{errors.password?.message}</FieldError>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          Sign in
        </Button>
      </form>

      {/* Demo identities — one tap signs in as each role to exercise the guards. */}
      <div className="space-y-2">
        <p className="text-center text-caption uppercase text-muted-fg">
          Or try a demo account
        </p>
        <div className="flex flex-wrap justify-center gap-1.5">
          {demos.map((d) => (
            <button
              key={d.email}
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setValue("email", d.email);
                setValue("password", DEMO_PASSWORD);
                signInWith(d.email, DEMO_PASSWORD);
              }}
              className="rounded-full border border-border px-2.5 py-1 text-xs font-medium transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
              title={d.email}
            >
              {ROLE_LABEL[d.role]} · {d.name.split(" ")[0]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
