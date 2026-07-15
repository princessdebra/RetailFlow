import Link from "next/link";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/pricing", label: "Pricing" },
      { href: "/onboarding", label: "Start free trial" },
    ],
  },
  {
    title: "Industries",
    links: [
      { href: "/features", label: "Pharmacies" },
      { href: "/features", label: "Hardware stores" },
      { href: "/features", label: "Electronics & cosmetics" },
      { href: "/features", label: "Bookstores & supermarkets" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Log in" },
      { href: "/onboarding", label: "Create a workspace" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <div className="flex items-center gap-2">
              <div className="grid size-7 place-items-center rounded-md bg-brand text-brand-fg">
                <span className="text-xs font-bold">R</span>
              </div>
              <span className="text-sm font-semibold">RetailFlow</span>
            </div>
            <p className="mt-3 max-w-xs text-sm text-muted-fg">
              One POS for every kind of shop — pharmacies, hardware stores, electronics,
              cosmetics, books, and mini supermarkets.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-fg">
                {col.title}
              </p>
              <ul className="mt-3 space-y-2">
                {col.links.map((link, i) => (
                  <li key={`${link.href}-${i}`}>
                    <Link href={link.href} className="text-sm text-muted-fg transition-colors hover:text-fg">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 border-t border-border pt-6 text-xs text-muted-fg">
          © {new Date().getFullYear()} RetailFlow. Built as a demo project — not a real company.
        </div>
      </div>
    </footer>
  );
}
