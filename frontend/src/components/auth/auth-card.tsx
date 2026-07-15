import * as React from "react";

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface shadow-lg animate-slide-up">
      <div className="flex flex-col items-center gap-3 px-7 pt-7 text-center">
        <div className="grid size-10 place-items-center rounded-lg bg-brand text-brand-fg">
          <span className="text-lg font-bold">R</span>
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-fg">{subtitle}</p>}
        </div>
      </div>

      {/* receipt tear line — the one POS-world flourish on this surface */}
      <div
        aria-hidden
        className="mx-7 mt-6 h-px"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, hsl(var(--border)) 0 6px, transparent 6px 12px)",
        }}
      />

      <div className="px-7 pb-7 pt-6">{children}</div>

      {footer && (
        <div className="border-t border-border px-7 py-4 text-center text-sm text-muted-fg">
          {footer}
        </div>
      )}
    </div>
  );
}
