"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, TriangleAlert } from "lucide-react";
import { customerApi } from "@/lib/api/customers";
import { ApiError } from "@/lib/api/client";
import { customerInputSchema, type Customer, type CustomerInput } from "@/lib/api/customer-types";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";

export function CustomerForm({
  businessId,
  customer,
  onSaved,
}: {
  businessId: string;
  customer?: Customer;
  onSaved: (c: Customer) => void;
}) {
  const qc = useQueryClient();
  const isEdit = !!customer;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CustomerInput>({
    resolver: zodResolver(customerInputSchema),
    defaultValues: customer
      ? { name: customer.name, phone: customer.phone, email: customer.email ?? "" }
      : { name: "", phone: "", email: "" },
  });

  const saveMut = useMutation({
    mutationFn: (v: CustomerInput) =>
      isEdit
        ? customerApi.update(businessId, customer!.id, v)
        : customerApi.create(businessId, v),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ["customers", businessId] });
      onSaved(c);
    },
  });

  return (
    <form onSubmit={handleSubmit((v) => saveMut.mutate(v))} className="space-y-4" noValidate>
      {saveMut.isError && (
        <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            {saveMut.error instanceof ApiError ? saveMut.error.message : "Couldn't save this customer."}
          </span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="name">Full name</Label>
        <Input id="name" placeholder="Daniel Mwangi" invalid={!!errors.name} {...register("name")} />
        <FieldError>{errors.name?.message}</FieldError>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="phone">Phone number</Label>
        <Input id="phone" type="tel" placeholder="+254 712 345 678" invalid={!!errors.phone} {...register("phone")} />
        <FieldError>{errors.phone?.message}</FieldError>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">Email <span className="text-muted-fg">(optional)</span></Label>
        <Input id="email" type="email" placeholder="customer@example.com" invalid={!!errors.email} {...register("email")} />
        <FieldError>{errors.email?.message}</FieldError>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={saveMut.isPending}>
        {saveMut.isPending && <Loader2 className="size-4 animate-spin" />}
        {isEdit ? "Save changes" : "Add customer"}
      </Button>
    </form>
  );
}
