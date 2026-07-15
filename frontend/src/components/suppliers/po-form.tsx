"use client";

import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, TriangleAlert, Plus, X } from "lucide-react";
import { purchaseOrderApi, supplierApi } from "@/lib/api/suppliers";
import { catalogApi } from "@/lib/api/catalog";
import { ApiError } from "@/lib/api/client";
import { poInputSchema, type POInput } from "@/lib/api/supplier-types";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function POForm({
  businessId,
  onSaved,
}: {
  businessId: string;
  onSaved: () => void;
}) {
  const qc = useQueryClient();

  const { data: suppliersList } = useQuery({
    queryKey: ["suppliers", businessId],
    queryFn: () => supplierApi.list(businessId),
  });
  const { data: productsList } = useQuery({
    queryKey: ["products", businessId],
    queryFn: () => catalogApi.listProducts(businessId),
  });
  const activeProducts = (productsList ?? []).filter((p) => p.status === "active");

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<POInput>({
    resolver: zodResolver(poInputSchema),
    defaultValues: {
      supplierId: "",
      lines: [{ productId: "", quantity: 1, unitCost: 0 }],
      notes: "",
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "lines" });

  const mut = useMutation({
    mutationFn: (v: POInput) => purchaseOrderApi.create(businessId, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-orders", businessId] });
      onSaved();
    },
  });

  return (
    <form onSubmit={handleSubmit((v) => mut.mutate(v))} className="space-y-5" noValidate>
      {mut.isError && (
        <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{mut.error instanceof ApiError ? mut.error.message : "Couldn't create PO."}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="supplierId">Supplier</Label>
        <Controller
          control={control}
          name="supplierId"
          render={({ field }) => (
            <Select id="supplierId" invalid={!!errors.supplierId} {...field}>
              <option value="" disabled>Select a supplier…</option>
              {(suppliersList ?? []).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          )}
        />
        <FieldError>{errors.supplierId?.message}</FieldError>
      </div>

      <div className="space-y-3">
        <Label>Line items</Label>
        {fields.map((f, i) => (
          <div key={f.id} className="flex items-start gap-2 rounded-md border border-border bg-surface-2/50 p-2">
            <div className="flex-1 space-y-2">
              <Controller
                control={control}
                name={`lines.${i}.productId`}
                render={({ field }) => (
                  <Select invalid={!!errors.lines?.[i]?.productId} {...field}>
                    <option value="" disabled>Product…</option>
                    {activeProducts.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                    ))}
                  </Select>
                )}
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    invalid={!!errors.lines?.[i]?.quantity}
                    {...register(`lines.${i}.quantity`)}
                  />
                  <FieldError>{errors.lines?.[i]?.quantity?.message}</FieldError>
                </div>
                <div>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Unit cost"
                    invalid={!!errors.lines?.[i]?.unitCost}
                    {...register(`lines.${i}.unitCost`)}
                  />
                  <FieldError>{errors.lines?.[i]?.unitCost?.message}</FieldError>
                </div>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mt-1"
              onClick={() => remove(i)}
              disabled={fields.length === 1}
              aria-label="Remove line"
            >
              <X className="size-4" />
            </Button>
          </div>
        ))}
        <FieldError>{errors.lines?.message}</FieldError>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => append({ productId: "", quantity: 1, unitCost: 0 })}
        >
          <Plus className="size-4" /> Add line
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Notes <span className="text-muted-fg">(optional)</span></Label>
        <Input id="notes" placeholder="Monthly restock, delivery by Friday…" {...register("notes")} />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={mut.isPending}>
        {mut.isPending && <Loader2 className="size-4 animate-spin" />}
        Create purchase order
      </Button>
    </form>
  );
}
