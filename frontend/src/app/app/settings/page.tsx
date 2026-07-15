"use client";

import * as React from "react";
import { Building2, Users, Tag, Blocks, Lock } from "lucide-react";
import { useActiveBusiness, useCurrentUser } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { BusinessProfileForm } from "@/components/settings/business-profile-form";
import { ProductFieldsEditor } from "@/components/settings/product-fields-editor";
import { ModuleToggles } from "@/components/settings/module-toggles";
import { TeamManager } from "@/components/team/team-manager";
import { Skeleton } from "@/components/ui/card";

const TABS = [
  { id: "business", label: "Business profile", icon: Building2, ownerOnly: false },
  { id: "team", label: "Team", icon: Users, ownerOnly: false },
  { id: "fields", label: "Product fields", icon: Tag, ownerOnly: true },
  { id: "modules", label: "Modules", icon: Blocks, ownerOnly: true },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function SettingsPage() {
  const { business, isLoading } = useActiveBusiness();
  const { data: user } = useCurrentUser();
  const isOwner = user?.role === "OWNER";

  const [tab, setTab] = React.useState<TabId>("business");
  const activeTab = TABS.find((t) => t.id === tab)?.ownerOnly && !isOwner ? "team" : tab;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-fg">
          {business ? `Workspace settings for ${business.name}` : "Loading…"}
        </p>
      </div>

      <div className="flex items-center gap-4 overflow-x-auto border-b border-border">
        {TABS.map((t) => {
          const locked = t.ownerOnly && !isOwner;
          return (
            <button
              key={t.id}
              onClick={() => !locked && setTab(t.id)}
              disabled={locked}
              className={cn(
                "flex shrink-0 items-center gap-1.5 border-b-2 px-1 pb-2 text-sm font-medium transition-colors",
                activeTab === t.id
                  ? "border-brand text-brand"
                  : locked
                  ? "border-transparent text-muted-fg/50 cursor-not-allowed"
                  : "border-transparent text-muted-fg hover:text-fg"
              )}
            >
              <t.icon className="size-4" />
              {t.label}
              {locked && <Lock className="size-3" />}
            </button>
          );
        })}
      </div>

      {isLoading || !business ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          {activeTab === "business" && <BusinessProfileForm business={business} />}
          {activeTab === "team" && (
            <div className="space-y-3">
              <TeamManager />
            </div>
          )}
          {activeTab === "fields" && isOwner && <ProductFieldsEditor businessId={business.id} />}
          {activeTab === "modules" && isOwner && <ModuleToggles />}
        </>
      )}
    </div>
  );
}
