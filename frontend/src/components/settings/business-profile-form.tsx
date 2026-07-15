"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, TriangleAlert, CheckCircle2 } from "lucide-react";
import * as React from "react";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/client";
import { businessInputSchema, type Business, type BusinessInput } from "@/lib/api/types";
import { INDUSTRY_TYPES, CURRENCIES } from "@/lib/constants";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function BusinessProfileForm({ business }: { business: Business }) {
  const qc = useQueryClient();
  const [savedAt, setSavedAt] = React.useState<number | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isDirty },
  } = useForm<BusinessInput>({
    resolver: zodResolver(businessInputSchema),
    defaultValues: {
      name: business.name,
      type: business.type,
      currency: business.currency,
      taxRate: Math.round(business.taxRate * 10000) / 100, // 0.16 -> 16
      logoText: business.logoText,
    },
  });

  const mut = useMutation({
    mutationFn: (v: BusinessInput) => api.updateBusiness(business.id, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["businesses"] });
      setSavedAt(Date.now());
    },
  });

  function onSubmit(v: BusinessInput) {
    // The form collects tax as a whole-number percent (e.g. 16); store as a fraction (0.16).
    mut.mutate({ ...v, taxRate: v.taxRate / 100 });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Business profile</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {mut.isError && (
            <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <span>{mut.error instanceof ApiError ? mut.error.message : "Couldn't save changes."}</span>
            </div>
          )}

          <div className="flex items-center gap-3">
            <Controller
              control={control}
              name="logoText"
              render={({ field }) => (
                <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-brand text-base font-bold text-brand-fg">
                  {(field.value || "··").slice(0, 2).toUpperCase()}
                </div>
              )}
            />
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="logoText">Monogram</Label>
              <Input
                id="logoText"
                maxLength={2}
                placeholder="MP"
                className="w-20 text-center uppercase"
                invalid={!!errors.logoText}
                {...register("logoText")}
              />
            </div>
          </div>
          <FieldError>{errors.logoText?.message}</FieldError>

          <div className="space-y-1.5">
            <Label htmlFor="name">Business name</Label>
            <Input id="name" invalid={!!errors.name} {...register("name")} />
            <FieldError>{errors.name?.message}</FieldError>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="type">Industry</Label>
            <Select id="type" invalid={!!errors.type} {...register("type")}>
              {INDUSTRY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
            <FieldError>{errors.type?.message}</FieldError>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="currency">Currency</Label>
              <Select id="currency" invalid={!!errors.currency} {...register("currency")}>
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.code} — {c.symbol}</option>
                ))}
              </Select>
              <FieldError>{errors.currency?.message}</FieldError>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="taxRate">Tax rate (%)</Label>
              <Input id="taxRate" type="number" step="0.01" min="0" max="100" invalid={!!errors.taxRate} {...register("taxRate")} />
              <FieldError>{errors.taxRate?.message}</FieldError>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <Button type="submit" disabled={!isDirty || mut.isPending}>
              {mut.isPending && <Loader2 className="size-4 animate-spin" />}
              Save changes
            </Button>
            {savedAt && !isDirty && (
              <span className="flex items-center gap-1 text-sm text-success">
                <CheckCircle2 className="size-4" /> Saved
              </span>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
