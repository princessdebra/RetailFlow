import { UtensilsCrossed, CalendarClock, Building2, Bell, Wifi } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, Badge } from "@/components/ui/card";

interface ModuleToggle {
  icon: typeof UtensilsCrossed;
  label: string;
  description: string;
}

const MODULES: ModuleToggle[] = [
  {
    icon: UtensilsCrossed,
    label: "Table management",
    description: "Table layout and order tickets for restaurants and cafés.",
  },
  {
    icon: CalendarClock,
    label: "Appointment billing",
    description: "Link appointments to invoices for clinics.",
  },
  {
    icon: Building2,
    label: "Multi-branch",
    description: "Manage stock and sales across multiple locations.",
  },
  {
    icon: Bell,
    label: "Low-stock notifications",
    description: "Push or email alerts when a product crosses its reorder level.",
  },
  {
    icon: Wifi,
    label: "Offline POS",
    description: "Keep ringing up sales during a connectivity loss; syncs when back online.",
  },
];

export function ModuleToggles() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Modules</CardTitle>
        <p className="text-sm text-muted-fg">
          Optional capabilities for later phases. Shown here so you know what's coming —
          nothing below changes behavior yet.
        </p>
      </CardHeader>
      <CardContent className="space-y-2 pt-0">
        {MODULES.map((m) => (
          <div
            key={m.label}
            className="flex items-center gap-3 rounded-md border border-border bg-surface-2/40 px-3 py-2.5 opacity-70"
          >
            <div className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-2 text-muted-fg">
              <m.icon className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{m.label}</p>
              <p className="text-xs text-muted-fg">{m.description}</p>
            </div>
            <Badge tone="neutral">Coming soon</Badge>
            {/* Disabled — this toggle has no effect yet, intentionally. */}
            <button
              disabled
              role="switch"
              aria-checked="false"
              aria-label={`${m.label} (coming soon)`}
              className="relative h-5 w-9 shrink-0 cursor-not-allowed rounded-full bg-border"
            >
              <span className="absolute left-0.5 top-0.5 size-4 rounded-full bg-surface shadow" />
            </button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
