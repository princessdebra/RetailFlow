"use client";

import type { AttributeDef } from "@/lib/api/catalog-types";
import { Input, Label, FieldError } from "@/components/ui/input";

/**
 * Renders one field per attribute the business has configured. This is the
 * whole mechanism for "industry-agnostic, no code branching": the form and
 * the product table never change — only this schema does, per business.
 */
export function AttributeFields({
  schema,
  values,
  onChange,
  errors,
}: {
  schema: AttributeDef[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  errors?: Record<string, string>;
}) {
  if (schema.length === 0) return null;

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-fg">
        Additional details
      </p>
      <div className="grid grid-cols-2 gap-3">
        {schema.map((attr) => (
          <div key={attr.key} className="space-y-1.5">
            <Label htmlFor={`attr-${attr.key}`}>
              {attr.label}
              {!attr.required && <span className="ml-1 text-muted-fg">(optional)</span>}
            </Label>
            <Input
              id={`attr-${attr.key}`}
              type={attr.type === "date" ? "date" : attr.type === "number" ? "number" : "text"}
              value={values[attr.key] ?? ""}
              onChange={(e) => onChange(attr.key, e.target.value)}
              invalid={!!errors?.[attr.key]}
            />
            <FieldError>{errors?.[attr.key]}</FieldError>
          </div>
        ))}
      </div>
    </div>
  );
}
