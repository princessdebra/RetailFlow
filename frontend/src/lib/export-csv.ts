/**
 * Client-side CSV export. Takes an array of flat objects, generates a CSV
 * string, and triggers a file download. Used by every exportable report.
 */
export function downloadCsv<T extends object>(
  rows: T[],
  filename: string,
  columns?: { key: keyof T & string; label: string }[]
) {
  if (rows.length === 0) return;
  const cols =
    columns ??
    (Object.keys(rows[0]) as (keyof T & string)[]).map((k) => ({ key: k, label: String(k) }));
  const header = cols.map((c) => escapeCell(c.label)).join(",");
  const body = rows
    .map((row) =>
      cols.map((c) => escapeCell(String((row as Record<string, unknown>)[c.key] ?? ""))).join(",")
    )
    .join("\n");
  const csv = header + "\n" + body;

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCell(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
