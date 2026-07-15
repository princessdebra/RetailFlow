"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, ArrowUp, ArrowDown, Loader2, TriangleAlert, Tag } from "lucide-react";
import { attributeSchemaApi } from "@/lib/api/attribute-schemas";
import { ApiError } from "@/lib/api/client";
import type { AttributeDef, AttributeType } from "@/lib/api/catalog-types";
import { Card, CardHeader, CardTitle, CardContent, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/states";

const TYPE_LABEL: Record<AttributeType, string> = { text: "Text", number: "Number", date: "Date" };

export function ProductFieldsEditor({ businessId }: { businessId: string }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["attribute-schema", businessId],
    queryFn: () => attributeSchemaApi.list(businessId),
  });

  const [draft, setDraft] = React.useState<AttributeDef[] | null>(null);
  React.useEffect(() => {
    if (data && draft === null) setDraft(data);
  }, [data, draft]);

  const saveMut = useMutation({
    mutationFn: (defs: AttributeDef[]) => attributeSchemaApi.set(businessId, defs),
    onSuccess: (saved) => {
      qc.invalidateQueries({ queryKey: ["attribute-schema", businessId] });
      setDraft(saved);
    },
  });

  if (isLoading || draft === null) {
    return <Card className="p-5"><Skeleton className="h-32 w-full" /></Card>;
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(data);

  function update(i: number, patch: Partial<AttributeDef>) {
    setDraft((d) => d!.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));
  }
  function remove(i: number) {
    setDraft((d) => d!.filter((_, idx) => idx !== i));
  }
  function move(i: number, dir: -1 | 1) {
    setDraft((d) => {
      const next = [...d!];
      const j = i + dir;
      if (j < 0 || j >= next.length) return d!;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }
  function addField() {
    setDraft((d) => [
      ...d!,
      { key: `field_${Date.now()}`, label: "", type: "text", required: false },
    ]);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Tag className="size-4 text-brand" /> Product fields
        </CardTitle>
        <p className="text-sm text-muted-fg">
          Extra fields shown on every product's form for this business — e.g. expiry date for
          a pharmacy, serial number for electronics. The product table and form never change;
          only this list does.
        </p>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        {saveMut.isError && (
          <div className="flex items-start gap-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <span>{saveMut.error instanceof ApiError ? saveMut.error.message : "Couldn't save."}</span>
          </div>
        )}

        {draft.length === 0 ? (
          <EmptyState
            icon={Tag}
            title="No custom fields yet"
            description="Add one below — e.g. Expiry date, Serial number, Size."
          />
        ) : (
          <ul className="space-y-2">
            {draft.map((field, i) => (
              <li
                key={i}
                className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface-2/40 p-2"
              >
                <div className="flex shrink-0 flex-col">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    className="rounded p-0.5 text-muted-fg hover:text-fg disabled:opacity-30"
                    aria-label="Move up"
                  >
                    <ArrowUp className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === draft.length - 1}
                    className="rounded p-0.5 text-muted-fg hover:text-fg disabled:opacity-30"
                    aria-label="Move down"
                  >
                    <ArrowDown className="size-3.5" />
                  </button>
                </div>

                <Input
                  value={field.label}
                  onChange={(e) => update(i, { label: e.target.value })}
                  placeholder="Field label, e.g. Expiry date"
                  className="min-w-[160px] flex-1"
                />
                <Select
                  value={field.type}
                  onChange={(e) => update(i, { type: e.target.value as AttributeType })}
                  className="w-28"
                >
                  {Object.entries(TYPE_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </Select>
                <label className="flex items-center gap-1.5 text-sm text-muted-fg">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(e) => update(i, { required: e.target.checked })}
                    className="size-3.5 accent-brand"
                  />
                  Required
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => remove(i)}
                  aria-label="Remove field"
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" size="sm" onClick={addField}>
            <Plus className="size-4" /> Add field
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!dirty || saveMut.isPending || draft.some((f) => !f.label.trim())}
            onClick={() => saveMut.mutate(draft)}
          >
            {saveMut.isPending && <Loader2 className="size-4 animate-spin" />}
            Save fields
          </Button>
          {draft.some((f) => !f.label.trim()) && (
            <span className="text-xs text-warning">Every field needs a label</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
