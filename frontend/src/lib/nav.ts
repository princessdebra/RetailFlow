import {
  LayoutDashboard,
  ScanLine,
  Package,
  Boxes,
  Sparkles,
  Users,
  Truck,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/api/types";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Roles allowed to see this item; undefined = all roles. */
  roles?: Role[];
}

export const navItems: NavItem[] = [
  { label: "Dashboard", href: "/app", icon: LayoutDashboard },
  { label: "Checkout", href: "/app/checkout", icon: ScanLine },
  { label: "Products", href: "/app/products", icon: Package, roles: ["OWNER", "MANAGER", "INVENTORY_CLERK"] },
  { label: "Inventory", href: "/app/inventory", icon: Boxes, roles: ["OWNER", "MANAGER", "INVENTORY_CLERK"] },
  { label: "Reorder", href: "/app/reorder", icon: Sparkles, roles: ["OWNER", "MANAGER", "INVENTORY_CLERK"] },
  { label: "Customers", href: "/app/customers", icon: Users },
  { label: "Suppliers", href: "/app/suppliers", icon: Truck, roles: ["OWNER", "MANAGER", "INVENTORY_CLERK"] },
  { label: "Reports", href: "/app/reports", icon: BarChart3, roles: ["OWNER", "MANAGER"] },
  { label: "Settings", href: "/app/settings", icon: Settings, roles: ["OWNER", "MANAGER"] },
];

export function visibleNav(role: Role): NavItem[] {
  return navItems.filter((i) => !i.roles || i.roles.includes(role));
}
