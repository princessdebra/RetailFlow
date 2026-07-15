"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, TriangleAlert } from "lucide-react";
import { supplierApi } from "@/lib/api/suppliers";
import { ApiError } from "@/lib/api/client";
import { supplierInputSchema, type Supplier, type SupplierInput } from "@/lib/api/supplier-types";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";

export function SupplierForm({
  businessId,
  supplier,
  onSaved,
}: {
  businessId: string;
  supplier?: Supplier;
  onSaved: () => void;
}) {
  const qc = useQueryClient();
  const isEdit = !!supplier;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SupplierInput>({
    resolver: zodResolver(supplierInputSchema),
    defaultValues: supplier
      ? { name: supplier.name, contactName: supplier.contactName ?? "", phone: supplier.phone ?? "", email: supplier.email ?? "" }
      : { name: "", contactName: "", phone: "", email: "" },
  });

  const mut = useMutation({
    mutationFn: (v: SupplierInput) =>
      isEdit ? supplierApi.update(businessId, supplier!.id, v) : supplierApi.create(businessId, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["suppliers", businessId] });
      onSaved();
    },
  });

  return (
    <form onSubmit={handleSubmit((v) => mut.mutate(v))} className="space-y-4" noValidate>
      {mut.isError && (
        <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{mut.error instanceof ApiError ? mut.error.message : "Couldn't save this supplier."}</span>
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="name">Company name</Label>
        <Input id="name" placeholder="MedSource Distributors" invalid={!!errors.name} {...register("name")} />
        <FieldError>{errors.name?.message}</FieldError>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="contactName">Contact person <span className="text-muted-fg">(optional)</span></Label>
        <Input id="contactName" placeholder="Alice Wangari" {...register("contactName")} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone <span className="text-muted-fg">(optional)</span></Label>
          <Input id="phone" type="tel" placeholder="+254 711 100 100" {...register("phone")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email <span className="text-muted-fg">(optional)</span></Label>
          <Input id="email" type="email" placeholder="orders@supplier.com" invalid={!!errors.email} {...register("email")} />
          <FieldError>{errors.email?.message}</FieldError>
        </div>
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={mut.isPending}>
        {mut.isPending && <Loader2 className="size-4 animate-spin" />}
        {isEdit ? "Save changes" : "Add supplier"}
      </Button>
    </form>
  );
}
