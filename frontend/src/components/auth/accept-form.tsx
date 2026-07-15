"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, TriangleAlert } from "lucide-react";
import { authApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/store/auth";
import { useTenant } from "@/lib/store/tenant";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput, Label, FieldError } from "@/components/ui/input";

const schema = z
  .object({
    name: z.string().min(1, "Enter your name"),
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .regex(/[0-9]/, "Include at least one number"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "Passwords don’t match",
    path: ["confirm"],
  });
type Values = z.infer<typeof schema>;

export function AcceptForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const signIn = useAuth((s) => s.signIn);
  const setActiveBusiness = useTenant((s) => s.setActiveBusiness);
  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit(v: Values) {
    setFormError(null);
    try {
      const result = await authApi.acceptInvite(token, v.name, v.password);
      signIn({
        accessToken: result.accessToken,
        user: result.user,
        businessIds: result.businessIds,
      });
      setActiveBusiness(result.user.businessId);
      router.replace("/app");
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Something went wrong. Try again."
      );
    }
  }

  if (!token) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto grid size-11 place-items-center rounded-full bg-danger-subtle text-danger">
          <TriangleAlert className="size-5" />
        </div>
        <p className="text-sm text-muted-fg">
          This invite link is missing its token. Ask the business owner to send you a fresh one.
        </p>
        <Link href="/login" className="block text-sm text-brand hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {formError && (
        <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="name">Your name</Label>
        <Input
          id="name"
          autoComplete="name"
          placeholder="e.g. Jordan Smith"
          invalid={!!errors.name}
          {...register("name")}
        />
        <FieldError>{errors.name?.message}</FieldError>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          invalid={!!errors.password}
          {...register("password")}
        />
        <FieldError>{errors.password?.message}</FieldError>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirm">Confirm password</Label>
        <PasswordInput
          id="confirm"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          invalid={!!errors.confirm}
          {...register("confirm")}
        />
        <FieldError>{errors.confirm?.message}</FieldError>
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="size-4 animate-spin" />}
        Accept invite & sign in
      </Button>
    </form>
  );
}
