/** The verticals RetailFlow serves out of the box — one data model, config only. */
export const INDUSTRY_TYPES = [
  "Pharmacy",
  "Hardware store",
  "Electronics store",
  "Cosmetics shop",
  "Bookstore",
  "Mini supermarket",
  "Clothing & apparel",
  "General retail",
] as const;

export type IndustryType = (typeof INDUSTRY_TYPES)[number];

export interface Currency {
  code: string;
  label: string;
  symbol: string;
}

export const CURRENCIES: Currency[] = [
  { code: "USD", label: "US Dollar", symbol: "$" },
  { code: "EUR", label: "Euro", symbol: "€" },
  { code: "GBP", label: "British Pound", symbol: "£" },
  { code: "KES", label: "Kenyan Shilling", symbol: "KSh" },
  { code: "NGN", label: "Nigerian Naira", symbol: "₦" },
  { code: "ZAR", label: "South African Rand", symbol: "R" },
  { code: "INR", label: "Indian Rupee", symbol: "₹" },
  { code: "GHS", label: "Ghanaian Cedi", symbol: "₵" },
];

export const ROLE_LABEL: Record<string, string> = {
  OWNER: "Owner",
  MANAGER: "Manager",
  CASHIER: "Cashier",
  INVENTORY_CLERK: "Inventory clerk",
};

/** Two-letter monogram used as a stand-in logo until uploads exist. */
export function monogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "··";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
