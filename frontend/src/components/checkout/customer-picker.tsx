"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, UserPlus, X, User } from "lucide-react";
import { customerApi } from "@/lib/api/customers";
import { useCart } from "@/lib/store/cart";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { CustomerForm } from "@/components/customers/customer-form";
import type { Customer } from "@/lib/api/customer-types";

export function CustomerPicker({ businessId }: { businessId: string }) {
  const customerId = useCart((s) => s.customerId);
  const customerName = useCart((s) => s.customerName);
  const setCustomer = useCart((s) => s.setCustomer);
  const [open, setOpen] = React.useState(false);
  const [newOpen, setNewOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");

  const { data: customers } = useQuery({
    queryKey: ["customers", businessId],
    queryFn: () => customerApi.list(businessId),
  });

  const filtered = React.useMemo(() => {
    if (!search.trim()) return customers ?? [];
    const q = search.toLowerCase();
    return (customers ?? []).filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)
    );
  }, [customers, search]);

  if (customerId) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md bg-brand-subtle px-3 py-2">
        <span className="flex items-center gap-1.5 text-sm font-medium text-brand">
          <User className="size-3.5" /> {customerName}
        </span>
        <button
          onClick={() => setCustomer(null, null)}
          className="rounded p-1 text-brand/60 hover:text-brand"
          aria-label="Remove customer"
        >
          <X className="size-3.5" />
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex w-full items-center gap-2 rounded-md border border-dashed border-border px-3 py-2 text-sm text-muted-fg transition-colors hover:border-brand hover:text-brand"
        >
          <User className="size-3.5" />
          {open ? "Select a customer…" : "Walk-in customer"}
        </button>

        {open && (
          <div className="absolute inset-x-0 top-full z-20 mt-1 rounded-lg border border-border bg-surface p-2 shadow-lg">
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-fg" />
              <Input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or phone…"
                className="h-8 pl-7 text-sm"
              />
            </div>
            <ul className="max-h-48 overflow-y-auto">
              {filtered.length === 0 ? (
                <li className="px-2 py-3 text-center text-sm text-muted-fg">
                  {search ? "No match" : "No customers yet"}
                </li>
              ) : (
                filtered.slice(0, 8).map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomer(c.id, c.name);
                        setOpen(false);
                        setSearch("");
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-surface-2"
                    >
                      <span className="flex-1 truncate font-medium">{c.name}</span>
                      <span className="text-xs text-muted-fg">{c.phone}</span>
                    </button>
                  </li>
                ))
              )}
            </ul>
            <div className="mt-1 border-t border-border pt-1">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setNewOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-brand hover:bg-brand-subtle"
              >
                <UserPlus className="size-3.5" /> Quick-add new customer
              </button>
            </div>
          </div>
        )}
      </div>

      <Drawer open={newOpen} onOpenChange={setNewOpen}>
        <DrawerContent title="Quick-add customer" description="Created during checkout — editable later.">
          <CustomerForm
            businessId={businessId}
            onSaved={(c) => {
              setCustomer(c.id, c.name);
              setNewOpen(false);
            }}
          />
        </DrawerContent>
      </Drawer>
    </>
  );
}
