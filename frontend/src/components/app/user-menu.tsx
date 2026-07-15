"use client";

import { useRouter } from "next/navigation";
import { LogOut, User as UserIcon, Settings } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useCurrentUser } from "@/lib/hooks";
import { useAuth } from "@/lib/store/auth";

const ROLE_LABEL: Record<string, string> = {
  OWNER: "Owner",
  MANAGER: "Manager",
  CASHIER: "Cashier",
  INVENTORY_CLERK: "Inventory clerk",
};

export function UserMenu() {
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const signOut = useAuth((s) => s.signOut);
  const initials =
    user?.name
      .split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("") ?? "··";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="grid size-9 place-items-center rounded-full bg-surface-2 text-sm font-semibold transition-colors hover:bg-border"
        aria-label="Account menu"
      >
        {initials}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <div className="px-2.5 py-2">
          <div className="text-sm font-semibold">{user?.name}</div>
          <div className="text-xs text-muted-fg">{user?.email}</div>
          <div className="mt-1 inline-flex rounded-full bg-brand-subtle px-2 py-0.5 text-xs font-medium text-brand">
            {user ? ROLE_LABEL[user.role] : ""}
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <UserIcon className="size-4" />
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Settings className="size-4" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-danger focus:bg-danger-subtle"
          onSelect={() => {
            signOut();
            router.replace("/login");
          }}
        >
          <LogOut className="size-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
