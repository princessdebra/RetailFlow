"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, TriangleAlert } from "lucide-react";
import { catalogApi } from "@/lib/api/catalog";
import { ApiError } from "@/lib/api/client";
import { productInputSchema, type Product, type ProductInput } from "@/lib/api/catalog-types";
import { flattenCategories } from "@/lib/category-tree";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { AttributeFields } from "@/components/products/attribute-fields";

export function ProductForm({
  businessId,
  product,
  defaultCategoryId,
  onSaved,
}: {
  businessId: string;
  product?: Product;
  defaultCategoryId?: string | null;
  onSaved: () => void;
}) {
  const qc = useQueryClient();
  const isEdit = !!product;
  const schema = catalogApi.attributeSchema(businessId);

  const { data: categories } = useQuery({
    queryKey: ["categories", businessId],
    queryFn: () => catalogApi.listCategories(businessId),
  });
  const flatCategories = flattenCategories(categories ?? []);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ProductInput>({
    resolver: zodResolver(productInputSchema),
    defaultValues: product
      ? {
          sku: product.sku,
          barcode: product.barcode ?? "",
          name: product.name,
          categoryId: product.categoryId,
          costPrice: product.costPrice,
          sellingPrice: product.sellingPrice,
          reorderLevel: product.reorderLevel,
          attributes: product.attributes,
        }
      : {
          sku: "",
          barcode: "",
          name: "",
          categoryId: defaultCategoryId ?? null,
          costPrice: 0,
          sellingPrice: 0,
          reorderLevel: 0,
          attributes: {},
        },
  });

  const saveMut = useMutation({
    mutationFn: (input: ProductInput) =>
      isEdit
        ? catalogApi.updateProduct(businessId, product!.id, input)
        : catalogApi.createProduct(businessId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products", businessId] });
      onSaved();
    },
  });

  return (
    <form
      id="product-form"
      onSubmit={handleSubmit((v) => saveMut.mutate(v))}
      className="space-y-5"
      noValidate
    >
      {saveMut.isError && (
        <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            {saveMut.error instanceof ApiError ? saveMut.error.message : "Couldn’t save the product."}
          </span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="name">Product name</Label>
        <Input id="name" placeholder="e.g. Paracetamol 500mg (100ct)" invalid={!!errors.name} {...register("name")} />
        <FieldError>{errors.name?.message}</FieldError>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="sku">SKU</Label>
          <Input id="sku" placeholder="MED-PARA-500" invalid={!!errors.sku} {...register("sku")} />
          <FieldError>{errors.sku?.message}</FieldError>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="barcode">Barcode</Label>
          <Input id="barcode" placeholder="Optional" {...register("barcode")} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="category">Category</Label>
        <Controller
          control={control}
          name="categoryId"
          render={({ field }) => (
            <Select
              id="category"
              value={field.value ?? ""}
              onChange={(e) => field.onChange(e.target.value || null)}
            >
              <option value="">Uncategorized</option>
              {flatCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </Select>
          )}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="costPrice">Cost price</Label>
          <Input id="costPrice" type="number" step="0.01" min="0" invalid={!!errors.costPrice} {...register("costPrice")} />
          <FieldError>{errors.costPrice?.message}</FieldError>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sellingPrice">Selling price</Label>
          <Input id="sellingPrice" type="number" step="0.01" min="0" invalid={!!errors.sellingPrice} {...register("sellingPrice")} />
          <FieldError>{errors.sellingPrice?.message}</FieldError>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reorderLevel">Reorder at</Label>
          <Input id="reorderLevel" type="number" min="0" invalid={!!errors.reorderLevel} {...register("reorderLevel")} />
          <FieldError>{errors.reorderLevel?.message}</FieldError>
        </div>
      </div>

      <Controller
        control={control}
        name="attributes"
        render={({ field }) => (
          <AttributeFields
            schema={schema}
            values={field.value}
            onChange={(key, value) => field.onChange({ ...field.value, [key]: value })}
          />
        )}
      />

      <Button type="submit" size="lg" className="w-full" disabled={saveMut.isPending}>
        {saveMut.isPending && <Loader2 className="size-4 animate-spin" />}
        {isEdit ? "Save changes" : "Add product"}
      </Button>
    </form>
  );
}
