"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Plus,
  UserPlus,
  Pencil,
  History,
  MoreHorizontal,
  Star,
  Phone,
  Mail,
} from "lucide-react";
import { customerApi } from "@/lib/api/customers";
import type { Customer } from "@/lib/api/customer-types";
import { useActiveBusiness } from "@/lib/hooks";
import { cn, formatMoney, formatNumber, timeAgo } from "@/lib/utils";
import { Card, Badge, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { CustomerForm } from "@/components/customers/customer-form";
import { PurchaseHistory } from "@/components/customers/purchase-history";

type DrawerState =
  | { kind: "none" }
  | { kind: "form"; customer?: Customer }
  | { kind: "history"; customer: Customer };

export default function CustomersPage() {
  const { business } = useActiveBusiness();
  const businessId = business?.id;
  const currency = business?.currency ?? "USD";

  const [query, setQuery] = React.useState("");
  const [drawer, setDrawer] = React.useState<DrawerState>({ kind: "none" });

  const customersQuery = useQuery({
    queryKey: ["customers", businessId],
    queryFn: () => customerApi.list(businessId!),
    enabled: !!businessId,
  });

  const all = customersQuery.data ?? [];
  const filtered = React.useMemo(() => {
    if (!query.trim()) return all;
    const q = query.toLowerCase();
    return all.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.email && c.email.toLowerCase().includes(q))
    );
  }, [all, query]);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
          <p className="text-sm text-muted-fg">
            {business ? `${all.length} registered customer${all.length !== 1 ? "s" : ""}` : "Loading…"}
          </p>
        </div>
        <Button onClick={() => setDrawer({ kind: "form" })}>
          <Plus className="size-4" /> Add customer
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-fg" />
        <Input
          placeholder="Search by name, phone, or email…"
          className="pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <Card className="overflow-hidden">
        {customersQuery.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : customersQuery.isError ? (
          <ErrorState onRetry={() => customersQuery.refetch()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={UserPlus}
            title={query ? "No customers match" : "No customers yet"}
            description={
              query
                ? "Try a different name, phone, or email."
                : "Add your first customer to start building loyalty."
            }
            action={
              !query ? (
                <Button size="sm" onClick={() => setDrawer({ kind: "form" })}>
                  <Plus className="size-4" /> Add customer
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-caption uppercase text-muted-fg">
                  <th className="px-4 py-2.5 font-semibold">Customer</th>
                  <th className="px-2 py-2.5 font-semibold">Contact</th>
                  <th className="px-2 py-2.5 text-right font-semibold">Spent</th>
                  <th className="px-2 py-2.5 text-right font-semibold">Visits</th>
                  <th className="px-2 py-2.5 text-right font-semibold">Loyalty</th>
                  <th className="w-10 px-2 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <CustomerRow
                    key={c.id}
                    customer={c}
                    currency={currency}
                    onEdit={() => setDrawer({ kind: "form", customer: c })}
                    onHistory={() => setDrawer({ kind: "history", customer: c })}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Drawer open={drawer.kind !== "none"} onOpenChange={(open) => !open && setDrawer({ kind: "none" })}>
        {drawer.kind === "form" && businessId && (
          <DrawerContent
            title={drawer.customer ? "Edit customer" : "Add customer"}
            description={drawer.customer ? drawer.customer.phone : "Phone number is unique per business."}
          >
            <CustomerForm
              businessId={businessId}
              customer={drawer.customer}
              onSaved={() => setDrawer({ kind: "none" })}
            />
          </DrawerContent>
        )}
        {drawer.kind === "history" && businessId && (
          <DrawerContent
            title={drawer.customer.name}
            description={`${formatNumber(drawer.customer.loyaltyPoints)} loyalty points · ${drawer.customer.visitCount} visits`}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <StatMini label="Total spent" value={formatMoney(drawer.customer.totalSpent, currency)} />
                <StatMini label="Visits" value={String(drawer.customer.visitCount)} />
                <StatMini label="Points" value={formatNumber(drawer.customer.loyaltyPoints)} />
              </div>
              <h3 className="text-sm font-semibold">Purchase history</h3>
              <PurchaseHistory businessId={businessId} customerId={drawer.customer.id} currency={currency} />
            </div>
          </DrawerContent>
        )}
      </Drawer>
    </div>
  );
}

function CustomerRow({
  customer,
  currency,
  onEdit,
  onHistory,
}: {
  customer: Customer;
  currency: string;
  onEdit: () => void;
  onHistory: () => void;
}) {
  const initials = customer.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <tr className="border-b border-border/60 last:border-0 hover:bg-surface-2/60">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-muted-fg">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium">{customer.name}</p>
            <p className="truncate text-xs text-muted-fg">
              Customer since {timeAgo(customer.createdAt)} ago
            </p>
          </div>
        </div>
      </td>
      <td className="px-2 py-3">
        <p className="flex items-center gap-1 text-muted-fg">
          <Phone className="size-3" /> {customer.phone}
        </p>
        {customer.email && (
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-fg">
            <Mail className="size-3" /> {customer.email}
          </p>
        )}
      </td>
      <td className="px-2 py-3 text-right tnum font-medium">{formatMoney(customer.totalSpent, currency)}</td>
      <td className="px-2 py-3 text-right tnum text-muted-fg">{customer.visitCount}</td>
      <td className="px-2 py-3 text-right">
        <Badge tone="brand">
          <Star className="size-3" />
          <span className="tnum">{formatNumber(customer.loyaltyPoints)}</span>
        </Badge>
      </td>
      <td className="px-2 py-3 text-right">
        <DropdownMenu>
          <DropdownMenuTrigger
            className="grid size-8 place-items-center rounded-md text-muted-fg transition-colors hover:bg-surface-2 hover:text-fg"
            aria-label="Customer actions"
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onEdit}>
              <Pencil className="size-4" /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onHistory}>
              <History className="size-4" /> Purchase history
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}

function StatMini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface-2 px-3 py-2.5 text-center">
      <p className="tnum text-base font-semibold">{value}</p>
      <p className="text-xs text-muted-fg">{label}</p>
    </div>
  );
}
