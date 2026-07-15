"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, MailCheck, ArrowRight } from "lucide-react";
import { authApi } from "@/lib/api/auth";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";

const schema = z.object({
  email: z.string().min(1, "Enter your email").email("Enter a valid email"),
});
type Values = z.infer<typeof schema>;

export function ForgotForm() {
  const [sent, setSent] = React.useState(false);
  const [devToken, setDevToken] = React.useState<string | undefined>();

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit(v: Values) {
    const res = await authApi.forgotPassword(v.email);
    setDevToken(res.devToken);
    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto grid size-11 place-items-center rounded-full bg-success-subtle text-success">
          <MailCheck className="size-5" />
        </div>
        <p className="text-sm text-muted-fg">
          If <span className="font-medium text-fg">{getValues("email")}</span> has an
          account, a reset link is on its way. It expires in 15 minutes.
        </p>

        {devToken && (
          <Link
            href={`/reset-password?token=${devToken}`}
            className="flex items-center justify-center gap-1.5 rounded-md bg-brand-subtle px-3 py-2 text-sm font-medium text-brand hover:bg-brand-subtle/70"
          >
            Open reset link (demo) <ArrowRight className="size-4" />
          </Link>
        )}

        <Link href="/login" className="block text-sm text-brand hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="size-4 animate-spin" />}
        Send reset link
      </Button>
    </form>
  );
}
