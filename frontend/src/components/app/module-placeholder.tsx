import { Construction } from "lucide-react";

export function ModulePlaceholder({
  title,
  module,
}: {
  title: string;
  module: string;
}) {
  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-surface px-6 py-20 text-center">
        <div className="grid size-12 place-items-center rounded-full bg-brand-subtle text-brand">
          <Construction className="size-5" />
        </div>
        <p className="text-sm font-semibold">{title} is on the way</p>
        <p className="max-w-sm text-sm text-muted-fg">
          This screen ships in <span className="font-medium text-fg">{module}</span> of
          the frontend build. The navigation, shell, and data layer it plugs into are
          already in place.
        </p>
      </div>
    </div>
  );
}
