"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, TriangleAlert, ArrowUp, ArrowDown } from "lucide-react";
import { catalogApi } from "@/lib/api/catalog";
import { inventoryApi } from "@/lib/api/inventory";
import { ApiError } from "@/lib/api/client";
import {
  adjustInputSchema,
  ADJUSTMENT_REASON_LABEL,
  type AdjustInput,
} from "@/lib/api/inventory-types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function AdjustStockForm({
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
    watch,
    formState: { errors },
  } = useForm<AdjustInput>({
    resolver: zodResolver(adjustInputSchema),
    defaultValues: {
      productId: defaultProductId ?? "",
      direction: "decrease",
      quantity: 1,
      reason: "damaged",
      note: "",
    },
  });

  const mut = useMutation({
    mutationFn: (v: AdjustInput) => inventoryApi.adjust(businessId, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stock-levels", businessId] });
      qc.invalidateQueries({ queryKey: ["inventory-tx", businessId] });
      onSaved();
    },
  });

  const direction = watch("direction");

  return (
    <form onSubmit={handleSubmit((v) => mut.mutate(v))} className="space-y-4" noValidate>
      <p className="text-sm text-muted-fg">
        Every adjustment is logged with a reason — this becomes part of the audit trail.
      </p>

      {mut.isError && (
        <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{mut.error instanceof ApiError ? mut.error.message : "Couldn’t record this adjustment."}</span>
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
        <Label>Direction</Label>
        <Controller
          control={control}
          name="direction"
          render={({ field }) => (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => field.onChange("increase")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                  field.value === "increase"
                    ? "border-success bg-success-subtle text-success"
                    : "border-input text-muted-fg hover:bg-surface-2"
                )}
              >
                <ArrowUp className="size-4" /> Increase
              </button>
              <button
                type="button"
                onClick={() => field.onChange("decrease")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                  field.value === "decrease"
                    ? "border-danger bg-danger-subtle text-danger"
                    : "border-input text-muted-fg hover:bg-surface-2"
                )}
              >
                <ArrowDown className="size-4" /> Decrease
              </button>
            </div>
          )}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="quantity">Quantity</Label>
          <Input id="quantity" type="number" min="1" invalid={!!errors.quantity} {...register("quantity")} />
          <FieldError>{errors.quantity?.message}</FieldError>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reason">Reason</Label>
          <Select id="reason" invalid={!!errors.reason} {...register("reason")}>
            {Object.entries(ADJUSTMENT_REASON_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="note">Note</Label>
        <Input id="note" placeholder="Optional — add detail for the audit trail" {...register("note")} />
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        variant={direction === "decrease" ? "danger" : "primary"}
        disabled={mut.isPending}
      >
        {mut.isPending && <Loader2 className="size-4 animate-spin" />}
        {direction === "increase" ? "Add stock" : "Remove stock"}
      </Button>
    </form>
  );
}
