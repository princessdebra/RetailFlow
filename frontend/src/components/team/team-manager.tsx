"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, UserPlus, MailWarning, UserMinus, UserCheck, TriangleAlert, Copy, Check } from "lucide-react";
import { teamApi, type Employee, type EmployeeStatus } from "@/lib/api/team";
import { ApiError } from "@/lib/api/client";
import type { Role } from "@/lib/api/types";
import { useActiveBusiness, useCurrentUser } from "@/lib/hooks";
import { ROLE_LABEL } from "@/lib/constants";
import { Card, CardHeader, CardTitle, CardContent, Badge, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState } from "@/components/ui/states";

const STATUS_TONE: Record<EmployeeStatus, "success" | "warning" | "neutral"> = {
  active: "success",
  invited: "warning",
  inactive: "neutral",
};
const ASSIGNABLE: Role[] = ["MANAGER", "CASHIER", "INVENTORY_CLERK"];

const inviteSchema = z.object({
  email: z.string().min(1, "Enter an email").email("Enter a valid email"),
  role: z.enum(["MANAGER", "CASHIER", "INVENTORY_CLERK"]),
});
type InviteValues = z.infer<typeof inviteSchema>;

export function TeamManager() {
  const { business } = useActiveBusiness();
  const businessId = business?.id;
  const { data: me } = useCurrentUser();
  const canManage = me?.role === "OWNER";
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["team", businessId],
    queryFn: () => teamApi.list(businessId!),
    enabled: !!businessId,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["team", businessId] });

  const inviteMut = useMutation({
    mutationFn: (v: InviteValues) => teamApi.invite(businessId!, v.email, v.role),
    onSuccess: invalidate,
  });
  const updateMut = useMutation({
    mutationFn: (args: { id: string; patch: { role?: Role; status?: EmployeeStatus } }) =>
      teamApi.update(businessId!, args.id, args.patch),
    onSuccess: invalidate,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { role: "CASHIER" },
  });

  function onInvite(v: InviteValues) {
    inviteMut.mutate(v, { onSuccess: () => reset({ email: "", role: "CASHIER" }) });
  }

  return (
    <div className="space-y-5">
      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <UserPlus className="size-4 text-brand" /> Invite a team member
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(onInvite)}
              className="flex flex-col gap-3 sm:flex-row sm:items-start"
              noValidate
            >
              <div className="flex-1">
                <Label htmlFor="invite-email" className="sr-only">Email</Label>
                <Input
                  id="invite-email"
                  type="email"
                  placeholder="teammate@business.com"
                  invalid={!!errors.email}
                  {...register("email")}
                />
                <FieldError>{errors.email?.message}</FieldError>
              </div>
              <Select className="sm:w-40" {...register("role")}>
                {ASSIGNABLE.map((r) => (
                  <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                ))}
              </Select>
              <Button type="submit" disabled={inviteMut.isPending}>
                {inviteMut.isPending && <Loader2 className="size-4 animate-spin" />}
                Send invite
              </Button>
            </form>
            {inviteMut.isError && (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-danger">
                <TriangleAlert className="size-4" />
                {inviteMut.error instanceof ApiError
                  ? inviteMut.error.message
                  : "Couldn’t send the invite."}
              </p>
            )}
            {inviteMut.isSuccess && inviteMut.data?.acceptToken && (
              <InviteLink token={inviteMut.data.acceptToken} email={inviteMut.data.email} />
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Team members</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {query.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : query.isError ? (
            <ErrorState onRetry={() => query.refetch()} />
          ) : query.data!.length === 0 ? (
            <EmptyState
              icon={UserPlus}
              title="No team members yet"
              description={canManage ? "Invite someone above to get started." : "An owner can add members here."}
            />
          ) : (
            <ul className="divide-y divide-border">
              {query.data!.map((member) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  canManage={canManage}
                  busy={updateMut.isPending}
                  onRole={(role) => updateMut.mutate({ id: member.id, patch: { role } })}
                  onStatus={(status) => updateMut.mutate({ id: member.id, patch: { status } })}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MemberRow({
  member,
  canManage,
  busy,
  onRole,
  onStatus,
}: {
  member: Employee;
  canManage: boolean;
  busy: boolean;
  onRole: (role: Role) => void;
  onStatus: (status: EmployeeStatus) => void;
}) {
  const isOwner = member.role === "OWNER";
  const initials = (member.name ?? member.email)
    .split(/[\s@.]+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-muted-fg">
        {member.status === "invited" ? <MailWarning className="size-4" /> : initials}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {member.name ?? <span className="text-muted-fg">Invitation pending</span>}
        </p>
        <p className="truncate text-xs text-muted-fg">{member.email}</p>
      </div>

      <Badge tone={STATUS_TONE[member.status]}>{member.status}</Badge>

      {canManage && !isOwner ? (
        <Select
          className="w-40"
          value={member.role}
          disabled={busy}
          onChange={(e) => onRole(e.target.value as Role)}
          aria-label={`Role for ${member.email}`}
        >
          {ASSIGNABLE.map((r) => (
            <option key={r} value={r}>{ROLE_LABEL[r]}</option>
          ))}
        </Select>
      ) : (
        <span className="w-40 text-sm text-muted-fg">{ROLE_LABEL[member.role]}</span>
      )}

      {canManage && !isOwner && (
        member.status === "inactive" ? (
          <Button variant="outline" size="sm" disabled={busy} onClick={() => onStatus("active")}>
            <UserCheck className="size-4" /> Reactivate
          </Button>
        ) : (
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => onStatus("inactive")}>
            <UserMinus className="size-4" /> Deactivate
          </Button>
        )
      )}
    </li>
  );
}

/**
 * Shows the shareable acceptance link after an invite. No email is sent in
 * this setup, so this link IS the delivery mechanism — the new member opens it,
 * sets a name + password, and joins. (In production the backend emails it and
 * never returns the token, so this panel simply won't render.)
 */
function InviteLink({ token, email }: { token: string; email: string }) {
  const [copied, setCopied] = React.useState(false);
  const url =
    (typeof window !== "undefined" ? window.location.origin : "") +
    "/accept-invite?token=" +
    encodeURIComponent(token);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked — the field is selectable as a fallback */
    }
  }

  return (
    <div className="mt-3 rounded-md border border-border bg-surface-2 px-3 py-2.5">
      <p className="mb-1 flex items-center gap-1.5 text-sm font-medium text-success">
        <Check className="size-4" /> Invite created for {email}
      </p>
      <p className="mb-2 text-xs text-muted-fg">
        No email is sent here — share this link so they can set a password and join:
      </p>
      <div className="flex items-center gap-2">
        <input
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 rounded border border-border bg-bg px-2 py-1 text-xs"
        />
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}
