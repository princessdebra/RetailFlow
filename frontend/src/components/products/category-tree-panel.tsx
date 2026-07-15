"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, FolderTree } from "lucide-react";
import { catalogApi } from "@/lib/api/catalog";
import { ApiError } from "@/lib/api/client";
import { buildCategoryTree, type CategoryNode } from "@/lib/category-tree";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function CategoryTreePanel({
  businessId,
  selected,
  onSelect,
  productCounts,
}: {
  businessId: string;
  selected: string | "all" | "uncategorized";
  onSelect: (id: string | "all" | "uncategorized") => void;
  productCounts: Record<string, number>;
}) {
  const qc = useQueryClient();
  const [adding, setAdding] = React.useState(false);
  const [name, setName] = React.useState("");
  const [parentId, setParentId] = React.useState<string>("");

  const { data: categories } = useQuery({
    queryKey: ["categories", businessId],
    queryFn: () => catalogApi.listCategories(businessId),
  });

  const createMut = useMutation({
    mutationFn: () => catalogApi.createCategory(businessId, name.trim(), parentId || null),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories", businessId] });
      setName("");
      setAdding(false);
    },
  });

  const tree = buildCategoryTree(categories ?? []);
  const totalActive = Object.values(productCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="w-full shrink-0 lg:w-56">
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-muted-fg">
          <FolderTree className="size-4" /> Categories
        </span>
        <Button variant="ghost" size="icon" className="size-7" onClick={() => setAdding((a) => !a)} aria-label="Add category">
          <Plus className="size-4" />
        </Button>
      </div>

      {adding && (
        <div className="mb-3 space-y-2 rounded-md border border-border bg-surface p-2">
          <Input
            autoFocus
            placeholder="Category name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Select value={parentId} onChange={(e) => setParentId(e.target.value)}>
            <option value="">No parent (top-level)</option>
            {(categories ?? []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
          {createMut.isError && (
            <p className="text-xs text-danger">
              {createMut.error instanceof ApiError ? createMut.error.message : "Couldn’t create category."}
            </p>
          )}
          <div className="flex gap-1.5">
            <Button
              size="sm"
              className="flex-1"
              disabled={!name.trim() || createMut.isPending}
              onClick={() => createMut.mutate()}
            >
              {createMut.isPending && <Loader2 className="size-3.5 animate-spin" />}
              Add
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <nav className="space-y-0.5 text-sm">
        <TreeItem
          label="All products"
          count={totalActive}
          active={selected === "all"}
          onClick={() => onSelect("all")}
        />
        {tree.map((node) => (
          <CategoryBranch key={node.id} node={node} depth={0} selected={selected} onSelect={onSelect} counts={productCounts} />
        ))}
        <TreeItem
          label="Uncategorized"
          count={productCounts["uncategorized"] ?? 0}
          active={selected === "uncategorized"}
          onClick={() => onSelect("uncategorized")}
          muted
        />
      </nav>
    </div>
  );
}

function CategoryBranch({
  node,
  depth,
  selected,
  onSelect,
  counts,
}: {
  node: CategoryNode;
  depth: number;
  selected: string | "all" | "uncategorized";
  onSelect: (id: string) => void;
  counts: Record<string, number>;
}) {
  return (
    <>
      <TreeItem
        label={node.name}
        count={counts[node.id] ?? 0}
        active={selected === node.id}
        onClick={() => onSelect(node.id)}
        depth={depth}
      />
      {node.children.map((child) => (
        <CategoryBranch key={child.id} node={child} depth={depth + 1} selected={selected} onSelect={onSelect} counts={counts} />
      ))}
    </>
  );
}

function TreeItem({
  label,
  count,
  active,
  onClick,
  depth = 0,
  muted = false,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  depth?: number;
  muted?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      style={{ paddingLeft: `${10 + depth * 14}px` }}
      className={cn(
        "flex w-full items-center justify-between rounded-md py-1.5 pr-2 text-left transition-colors",
        active ? "bg-brand-subtle text-brand font-medium" : "hover:bg-surface-2",
        muted && !active && "text-muted-fg"
      )}
    >
      <span className="truncate">{label}</span>
      <span className="tnum text-xs text-muted-fg">{count}</span>
    </button>
  );
}
