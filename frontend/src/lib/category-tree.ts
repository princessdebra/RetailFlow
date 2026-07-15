import type { Category } from "@/lib/api/catalog-types";

export interface CategoryNode extends Category {
  children: CategoryNode[];
}

export function buildCategoryTree(categories: Category[]): CategoryNode[] {
  const byId = new Map<string, CategoryNode>(
    categories.map((c) => [c.id, { ...c, children: [] }])
  );
  const roots: CategoryNode[] = [];
  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  const sortByName = (a: CategoryNode, b: CategoryNode) => a.name.localeCompare(b.name);
  roots.sort(sortByName);
  for (const n of byId.values()) n.children.sort(sortByName);
  return roots;
}

export interface FlatCategoryOption {
  id: string;
  label: string; // indented for select rendering
  depth: number;
}

/** Flattened, depth-indented options — used by the category <select>. */
export function flattenCategories(categories: Category[]): FlatCategoryOption[] {
  const tree = buildCategoryTree(categories);
  const out: FlatCategoryOption[] = [];
  const walk = (nodes: CategoryNode[], depth: number) => {
    for (const n of nodes) {
      out.push({ id: n.id, label: `${"— ".repeat(depth)}${n.name}`, depth });
      walk(n.children, depth + 1);
    }
  };
  walk(tree, 0);
  return out;
}

export function categoryPath(categories: Category[], categoryId: string | null): string {
  if (!categoryId) return "Uncategorized";
  const byId = new Map(categories.map((c) => [c.id, c]));
  const parts: string[] = [];
  let cur = byId.get(categoryId);
  while (cur) {
    parts.unshift(cur.name);
    cur = cur.parentId ? byId.get(cur.parentId) : undefined;
  }
  return parts.join(" / ") || "Uncategorized";
}
