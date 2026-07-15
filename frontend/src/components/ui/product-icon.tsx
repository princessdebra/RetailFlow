import {
  Pill,
  Shield,
  Citrus,
  FlaskConical,
  Hand,
  Wrench,
  Droplet,
  Paintbrush,
  Package,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Stand-in product "photo" until real image uploads exist — a category-level
 * icon key (set in mock data) rather than a literal emoji, so the look stays
 * consistent with the rest of the icon system (stroke width, sizing, theme).
 */
export const PRODUCT_ICONS: Record<string, LucideIcon> = {
  pill: Pill,
  shield: Shield,
  citrus: Citrus,
  flask: FlaskConical,
  hand: Hand,
  wrench: Wrench,
  droplet: Droplet,
  paintbrush: Paintbrush,
  package: Package,
};

export function ProductIcon({
  icon,
  className,
}: {
  icon: string;
  className?: string;
}) {
  const Icon = PRODUCT_ICONS[icon] ?? Package;
  return <Icon className={cn("size-4", className)} />;
}
