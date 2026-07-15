import type { Role } from "@/lib/api/types";
import { navItems } from "./nav";

/**
 * Roles permitted to view a path. Derived from the nav model so UI visibility
 * and route guards can never drift apart. `null` = any authenticated role.
 *
 * This is the client-side mirror of the server-side @PreAuthorize the Spring
 * backend will enforce — the UI hides what a role can't do, the API rejects it.
 */
export function rolesForPath(pathname: string): Role[] | null {
  // Most specific match wins; the dashboard ("/app") matches only exactly.
  const specific = navItems
    .filter((i) => i.href !== "/app" && pathname.startsWith(i.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (specific) return specific.roles ?? null;
  if (pathname === "/app") return null;
  return null;
}

export function canAccess(role: Role, pathname: string): boolean {
  const roles = rolesForPath(pathname);
  return !roles || roles.includes(role);
}
