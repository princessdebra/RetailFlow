"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus, X, ArrowRight, ArrowLeft, Check, TriangleAlert } from "lucide-react";
import { onboardingApi } from "@/lib/api/onboarding";
import { teamApi } from "@/lib/api/team";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/store/auth";
import { useTenant } from "@/lib/store/tenant";
import { useWorkspace } from "@/lib/store/workspace";
import { INDUSTRY_TYPES, CURRENCIES, ROLE_LABEL } from "@/lib/constants";
import type { Role } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const schema = z.object({
  ownerName: z.string().min(1, "Enter your name"),
  ownerEmail: z.string().min(1, "Enter your email").email("Enter a valid email"),
  ownerPassword: z.string().min(8, "Use at least 8 characters"),
  bizName: z.string().min(1, "Name your business"),
  bizType: z.string().min(1, "Pick an industry"),
  currency: z.string().min(1, "Pick a currency"),
  taxRate: z.coerce.number().min(0, "0 or more").max(100, "Must be 100 or less"),
  invites: z.array(
    z.object({
      email: z.string().email("Invalid email").or(z.literal("")),
      role: z.enum(["MANAGER", "CASHIER", "INVENTORY_CLERK"]),
    })
  ),
});
type Values = z.infer<typeof schema>;

const STEPS = ["Account", "Business", "Team"] as const;
const STEP_FIELDS: (keyof Values)[][] = [
  ["ownerName", "ownerEmail", "ownerPassword"],
  ["bizName", "bizType", "currency", "taxRate"],
  ["invites"],
];

export function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = React.useState(0);
  const [formError, setFormError] = React.useState<string | null>(null);
  const signIn = useAuth((s) => s.signIn);
  const setActiveBusiness = useTenant((s) => s.setActiveBusiness);
  const addBusiness = useWorkspace((s) => s.addBusiness);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      ownerName: "",
      ownerEmail: "",
      ownerPassword: "",
      bizName: "",
      bizType: "",
      currency: "USD",
      taxRate: 0,
      invites: [{ email: "", role: "CASHIER" }],
    },
  });
  const { register, handleSubmit, trigger, control, formState } = form;
  const { fields, append, remove } = useFieldArray({ control, name: "invites" });

  async function next() {
    const ok = await trigger(STEP_FIELDS[step]);
    if (ok) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function onSubmit(v: Values) {
    setFormError(null);
    const invites = v.invites.filter((i) => i.email.trim() !== "");
    try {
      const result = await onboardingApi.register({
        owner: { name: v.ownerName, email: v.ownerEmail, password: v.ownerPassword },
        business: {
          name: v.bizName,
          type: v.bizType,
          currency: v.currency,
          taxRate: v.taxRate / 100,
        },
        invites,
      });
      addBusiness(result.business);
      signIn({
        accessToken: result.accessToken,
        user: result.user,
        businessIds: result.businessIds,
      });
      setActiveBusiness(result.business.id);
      // fire invites (best effort — failures here shouldn't block entry)
      await Promise.allSettled(
        invites.map((i) => teamApi.invite(result.business.id, i.email, i.role))
      );
      router.replace("/app");
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Couldn’t create your workspace. Try again."
      );
    }
  }

  const submitting = formState.isSubmitting;

  return (
    <div className="w-full max-w-[440px]">
      {/* stepper */}
      <ol className="mb-6 flex items-center gap-2">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2">
            <div
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors",
                i < step && "bg-brand text-brand-fg",
                i === step && "bg-brand text-brand-fg ring-4 ring-brand-subtle",
                i > step && "bg-surface-2 text-muted-fg"
              )}
            >
              {i < step ? <Check className="size-3.5" /> : i + 1}
            </div>
            <span
              className={cn(
                "text-sm font-medium",
                i === step ? "text-fg" : "text-muted-fg"
              )}
            >
              {label}
            </span>
            {i < STEPS.length - 1 && <div className="h-px flex-1 bg-border" />}
          </li>
        ))}
      </ol>

      <div className="rounded-xl border border-border bg-surface p-6 shadow-lg">
        {formError && (
          <div className="mb-4 flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          {step === 0 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <h2 className="text-base font-semibold">Create your account</h2>
                <p className="text-sm text-muted-fg">You’ll be the workspace owner.</p>
              </div>
              <Field label="Full name" error={formState.errors.ownerName?.message}>
                <Input placeholder="Amara Okeke" invalid={!!formState.errors.ownerName} {...register("ownerName")} />
              </Field>
              <Field label="Work email" error={formState.errors.ownerEmail?.message}>
                <Input type="email" placeholder="you@business.com" invalid={!!formState.errors.ownerEmail} {...register("ownerEmail")} />
              </Field>
              <Field label="Password" error={formState.errors.ownerPassword?.message}>
                <PasswordInput placeholder="At least 8 characters" invalid={!!formState.errors.ownerPassword} {...register("ownerPassword")} />
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <h2 className="text-base font-semibold">About your business</h2>
                <p className="text-sm text-muted-fg">This tailors labels and tax — change it anytime.</p>
              </div>
              <Field label="Business name" error={formState.errors.bizName?.message}>
                <Input placeholder="Meridian Pharmacy" invalid={!!formState.errors.bizName} {...register("bizName")} />
              </Field>
              <Field label="Industry" error={formState.errors.bizType?.message}>
                <Select invalid={!!formState.errors.bizType} {...register("bizType")}>
                  <option value="" disabled>Select an industry…</option>
                  {INDUSTRY_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </Select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Currency" error={formState.errors.currency?.message}>
                  <Select invalid={!!formState.errors.currency} {...register("currency")}>
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.code} — {c.symbol}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Tax rate (%)" error={formState.errors.taxRate?.message}>
                  <Input type="number" step="0.01" min="0" max="100" placeholder="0" invalid={!!formState.errors.taxRate} {...register("taxRate")} />
                </Field>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <h2 className="text-base font-semibold">Invite your team</h2>
                <p className="text-sm text-muted-fg">Optional — add people now or later from Settings.</p>
              </div>
              <div className="space-y-2">
                {fields.map((f, i) => (
                  <div key={f.id} className="flex items-start gap-2">
                    <div className="flex-1">
                      <Input
                        type="email"
                        placeholder="teammate@business.com"
                        invalid={!!formState.errors.invites?.[i]?.email}
                        {...register(`invites.${i}.email` as const)}
                      />
                      <FieldError>{formState.errors.invites?.[i]?.email?.message}</FieldError>
                    </div>
                    <Select className="w-36" {...register(`invites.${i}.role` as const)}>
                      {(["MANAGER", "CASHIER", "INVENTORY_CLERK"] as Role[]).map((r) => (
                        <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                      ))}
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(i)}
                      disabled={fields.length === 1}
                      aria-label="Remove invite"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => append({ email: "", role: "CASHIER" })}>
                <Plus className="size-4" />
                Add another
              </Button>
            </div>
          )}

          {/* nav */}
          <div className="mt-6 flex items-center justify-between gap-3">
            {step > 0 ? (
              <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={submitting}>
                <ArrowLeft className="size-4" /> Back
              </Button>
            ) : (
              <span className="text-sm text-muted-fg">
                Have an account?{" "}
                <Link href="/login" className="font-medium text-brand hover:underline">Sign in</Link>
              </span>
            )}

            {step < STEPS.length - 1 ? (
              <Button type="button" onClick={next}>
                Continue <ArrowRight className="size-4" />
              </Button>
            ) : (
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Create workspace
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      <FieldError>{error}</FieldError>
    </div>
  );
}
