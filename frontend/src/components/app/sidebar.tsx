"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUi } from "@/lib/store/ui";
import { useCurrentUser } from "@/lib/hooks";
import { visibleNav } from "@/lib/nav";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function Sidebar() {
  const pathname = usePathname();
  const collapsed = useUi((s) => s.sidebarCollapsed);
  const toggle = useUi((s) => s.toggleSidebar);
  const { data: user } = useCurrentUser();
  const items = visibleNav(user?.role ?? "CASHIER");

  return (
    <aside
      className={cn(
        "sticky top-0 flex h-dvh shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200",
        collapsed ? "w-[68px]" : "w-[244px]"
      )}
    >
      <div className="flex h-14 items-center gap-2 px-4">
        <div className="grid size-8 shrink-0 place-items-center rounded-md bg-brand text-brand-fg">
          <span className="text-sm font-bold">R</span>
        </div>
        {!collapsed && (
          <span className="truncate text-sm font-semibold tracking-tight">
            RetailFlow
          </span>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 px-3 py-2">
        {items.map((item) => {
          const active =
            item.href === "/app"
              ? pathname === "/app"
              : pathname.startsWith(item.href);
          const link = (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-subtle text-brand"
                  : "text-muted-fg hover:bg-surface-2 hover:text-fg",
                collapsed && "justify-center px-0"
              )}
            >
              {/* signature: a brand bar marks the active section */}
              {active && (
                <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r bg-brand" />
              )}
              <item.icon className="size-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
          return collapsed ? (
            <Tooltip key={item.href} delayDuration={0}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          ) : (
            link
          );
        })}
      </nav>

      <button
        onClick={toggle}
        className="flex h-12 items-center gap-3 border-t border-border px-4 text-sm text-muted-fg transition-colors hover:text-fg"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? (
          <PanelLeft className="size-[18px]" />
        ) : (
          <>
            <PanelLeftClose className="size-[18px]" />
            <span>Collapse</span>
          </>
        )}
      </button>
    </aside>
  );
}
