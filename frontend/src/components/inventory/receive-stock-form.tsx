"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, TriangleAlert } from "lucide-react";
import { catalogApi } from "@/lib/api/catalog";
import { inventoryApi } from "@/lib/api/inventory";
import { ApiError } from "@/lib/api/client";
import { receiveInputSchema, type ReceiveInput } from "@/lib/api/inventory-types";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function ReceiveStockForm({
  businessId,
  defaultProductId,
  onSaved,
}: {
  businessId: string;
  defaultProductId?: string;
  onSaved: () => void;
}) {
  const qc = useQueryClient();
  const { data: products } = useQuery({
    queryKey: ["products", businessId],
    queryFn: () => catalogApi.listProducts(businessId),
  });
  const active = (products ?? []).filter((p) => p.status === "active");

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ReceiveInput>({
    resolver: zodResolver(receiveInputSchema),
    defaultValues: { productId: defaultProductId ?? "", quantity: 1, reference: "" },
  });

  const mut = useMutation({
    mutationFn: (v: ReceiveInput) => inventoryApi.receive(businessId, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stock-levels", businessId] });
      qc.invalidateQueries({ queryKey: ["inventory-tx", businessId] });
      onSaved();
    },
  });

  return (
    <form onSubmit={handleSubmit((v) => mut.mutate(v))} className="space-y-4" noValidate>
      <p className="text-sm text-muted-fg">
        Recording a receipt adds an immutable entry to this product's stock ledger.
      </p>

      {mut.isError && (
        <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{mut.error instanceof ApiError ? mut.error.message : "Couldn’t record this receipt."}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="productId">Product</Label>
        <Controller
          control={control}
          name="productId"
          render={({ field }) => (
            <Select id="productId" invalid={!!errors.productId} {...field}>
              <option value="" disabled>Select a product…</option>
              {active.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
              ))}
            </Select>
          )}
        />
        <FieldError>{errors.productId?.message}</FieldError>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="quantity">Quantity received</Label>
        <Input id="quantity" type="number" min="1" invalid={!!errors.quantity} {...register("quantity")} />
        <FieldError>{errors.quantity?.message}</FieldError>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reference">Supplier / reference</Label>
        <Input id="reference" placeholder="Optional — e.g. supplier name or PO number" {...register("reference")} />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={mut.isPending}>
        {mut.isPending && <Loader2 className="size-4 animate-spin" />}
        Record receipt
      </Button>
    </form>
  );
}
