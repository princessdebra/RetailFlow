"use client";

import { ChevronsUpDown, Check, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useTenant } from "@/lib/store/tenant";
import { useBusinesses } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export function BusinessSwitcher() {
  const { data: businesses } = useBusinesses();
  const activeId = useTenant((s) => s.activeBusinessId);
  const setActive = useTenant((s) => s.setActiveBusiness);
  const active = businesses?.find((b) => b.id === activeId) ?? businesses?.[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-surface-2">
        <div className="grid size-7 shrink-0 place-items-center rounded-md bg-brand text-xs font-bold text-brand-fg">
          {active?.logoText ?? "··"}
        </div>
        <div className="hidden min-w-0 sm:block">
          <div className="truncate text-sm font-semibold leading-tight">
            {active?.name ?? "Loading…"}
          </div>
          <div className="truncate text-xs text-muted-fg leading-tight">
            {active?.type}
          </div>
        </div>
        <ChevronsUpDown className="size-4 text-muted-fg" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>Businesses</DropdownMenuLabel>
        {businesses?.map((b) => (
          <DropdownMenuItem key={b.id} onSelect={() => setActive(b.id)}>
            <div className="grid size-6 place-items-center rounded bg-surface-2 text-[10px] font-bold">
              {b.logoText}
            </div>
            <span className="flex-1 truncate">{b.name}</span>
            <Check
              className={cn(
                "size-4 text-brand",
                b.id === activeId ? "opacity-100" : "opacity-0"
              )}
            />
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-muted-fg">
          <Plus className="size-4" />
          Add business
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
