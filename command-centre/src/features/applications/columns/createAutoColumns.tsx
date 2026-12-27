import type { ColumnDef } from "@tanstack/react-table";
import { Star } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";

/**
 * Fields we never want to show as a raw column (internal ids, foreign keys,
 * audit timestamps, secrets). Extend this list if a new backend leaks something
 * similar.
 */
export const HIDDEN_FIELDS = new Set([
  "id",
  "password",
  "passwordHash",
  "refreshToken",
  "createdAt",
  "updatedAt",
  "deletedAt",
  "userId",
  "slug",
]);

/** Returns true for raw primary IDs, foreign-key `*Id` columns, and internal fields. */
export function isHiddenField(key: string): boolean {
  if (HIDDEN_FIELDS.has(key)) return true;
  if (/Id$/.test(key) || /_id$/i.test(key)) return true;
  return false;
}

export function humanize(key: string): string {
  if (key === "_count") return "Summary";
  if (key === "sku") return "SKU";
  if (key === "isbn") return "ISBN";

  const spaced = key
    .replace(/^_+/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ");

  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function isImageField(key: string, value: unknown): value is string {
  if (typeof value !== "string") return false;

  return (
    /image|photo|avatar|thumbnail|picture|cover|logo/i.test(key) ||
    /\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i.test(value)
  );
}

function isCurrencyField(key: string): boolean {
  return /price|amount|cost|salary|total|fee/i.test(key) && !/copies|qty|quantity/i.test(key);
}

function isDateField(key: string, value: unknown): boolean {
  if (typeof value !== "string") return false;

  return /date|_at$|At$/i.test(key) && !Number.isNaN(Date.parse(value));
}

function isCodeField(key: string): boolean {
  return /^(code|sku|isbn|invoice|orderNumber|employeeCode|membershipNumber)$/i.test(key);
}

function isStatusOrTypeField(key: string): boolean {
  return /^(status|type|role|appType|relationship)$/i.test(key);
}

function isLongTextField(key: string): boolean {
  return /description|body|caption|comment|message|bio|address|notes|remarks/i.test(key);
}

const STATUS_BADGE_MAP: Record<string, string> = {
  COMPLETED: "bg-emerald-100 text-emerald-700 hover:bg-emerald-100",
  PAID: "bg-emerald-100 text-emerald-700 hover:bg-emerald-100",
  SUCCESS: "bg-emerald-100 text-emerald-700 hover:bg-emerald-100",
  ACTIVE: "bg-emerald-100 text-emerald-700 hover:bg-emerald-100",
  PURCHASE: "bg-emerald-100 text-emerald-700 hover:bg-emerald-100",
  PENDING: "bg-amber-100 text-amber-700 hover:bg-amber-100",
  IN_TRANSIT: "bg-blue-100 text-blue-700 hover:bg-blue-100",
  PROCESSING: "bg-blue-100 text-blue-700 hover:bg-blue-100",
  TRANSFER: "bg-blue-100 text-blue-700 hover:bg-blue-100",
  ADJUSTMENT: "bg-violet-100 text-violet-700 hover:bg-violet-100",
  CANCELLED: "bg-red-100 text-red-700 hover:bg-red-100",
  FAILED: "bg-red-100 text-red-700 hover:bg-red-100",
  SALE: "bg-orange-100 text-orange-700 hover:bg-orange-100",
  ADMIN: "bg-indigo-100 text-indigo-700 hover:bg-indigo-100",
  MEMBER: "bg-slate-100 text-slate-700 hover:bg-slate-100",
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("id-ID", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function extractRelationLabel(record: Record<string, unknown>): {
  primary: string;
  secondary?: string;
} | null {
  // User / Author / Recipient / Actor
  if (typeof record.fullName === "string" && record.fullName) {
    return {
      primary: record.fullName,
      secondary: typeof record.email === "string" ? record.email : undefined,
    };
  }

  // Named or titled entity (Department, Job, Warehouse, Product, Book, Thread, Category, Publisher, Supplier)
  const primary =
    record.name ??
    record.title ??
    record.label ??
    record.caption ??
    record.code ??
    record.invoice ??
    record.orderNumber;

  if (typeof primary === "string" && primary) {
    const secondary =
      typeof record.code === "string" && record.code !== primary
        ? record.code
        : typeof record.sku === "string" && record.sku !== primary
          ? record.sku
          : typeof record.isbn === "string" && record.isbn !== primary
            ? record.isbn
            : undefined;
    return { primary, secondary };
  }

  // Nested employee -> user
  if (record.user && typeof record.user === "object") {
    return extractRelationLabel(record.user as Record<string, unknown>);
  }

  // Nested stock -> product + warehouse
  if (record.product && typeof record.product === "object") {
    const prod = extractRelationLabel(record.product as Record<string, unknown>);
    const wh =
      record.warehouse && typeof record.warehouse === "object"
        ? extractRelationLabel(record.warehouse as Record<string, unknown>)
        : null;
    if (prod) {
      return { primary: prod.primary, secondary: wh?.primary ?? prod.secondary };
    }
  }

  return null;
}

/** Keep relationship-only rows such as likes and favorites useful in CSV. */
export function exportValue(value: unknown): unknown {
  if (!value || typeof value !== "object") return value ?? "";
  return extractRelationLabel(value as Record<string, unknown>)?.primary ?? "";
}

export function renderValue(key: string, value: unknown): ReactNode {
  if (value === null || value === undefined || value === "") {
    return <span className="text-slate-300">—</span>;
  }

  if (isImageField(key, value)) {
    return (
      <img
        src={value}
        alt={key}
        loading="lazy"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = "https://placehold.co/64x64";
        }}
        className="h-10 w-10 rounded-lg object-cover shadow-sm"
      />
    );
  }

  if (typeof value === "boolean") {
    if (key === "isActive") {
      return value ? (
        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
          Active
        </Badge>
      ) : (
        <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100">
          Inactive
        </Badge>
      );
    }
    if (key === "isRead") {
      return value ? (
        <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100">
          Read
        </Badge>
      ) : (
        <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
          Unread
        </Badge>
      );
    }
    return value ? (
      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
        Yes
      </Badge>
    ) : (
      <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100">
        No
      </Badge>
    );
  }

  if (key === "rating" && typeof value === "number") {
    const stars = Math.max(0, Math.min(5, Math.round(value)));
    return (
      <div className="flex items-center gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={`h-3.5 w-3.5 ${
              i < stars
                ? "fill-amber-400 text-amber-400"
                : "text-slate-200"
            }`}
          />
        ))}
        <span className="ml-1 text-xs font-semibold text-slate-600">
          {value}
        </span>
      </div>
    );
  }

  if (typeof value === "number" && isCurrencyField(key)) {
    return (
      <span className="font-semibold tabular-nums text-emerald-700">
        {formatCurrency(value)}
      </span>
    );
  }

  if (typeof value === "number") {
    return (
      <span className="font-medium tabular-nums text-slate-800">
        {value.toLocaleString("id-ID")}
      </span>
    );
  }

  if (isDateField(key, value)) {
    return (
      <span className="whitespace-nowrap text-slate-600">
        {formatDate(value as string)}
      </span>
    );
  }

  if (typeof value === "string" && isCodeField(key)) {
    return (
      <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
        {value}
      </span>
    );
  }

  if (typeof value === "string" && isStatusOrTypeField(key)) {
    const normalized = value.toUpperCase();
    const style =
      STATUS_BADGE_MAP[normalized] ??
      "bg-slate-100 text-slate-700 hover:bg-slate-100";
    return (
      <Badge className={`font-medium ${style}`}>
        {value.replace(/_/g, " ")}
      </Badge>
    );
  }

  // Prisma `_count` object -> neat compact count pills
  if (key === "_count" && typeof value === "object" && !Array.isArray(value)) {
    const entries = Object.entries(value as Record<string, unknown>).filter(
      ([, v]) => typeof v === "number",
    );
    if (entries.length === 0) return <span className="text-slate-300">—</span>;
    return (
      <div className="flex flex-wrap gap-1.5">
        {entries.map(([k, v]) => (
          <span
            key={k}
            className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
          >
            <strong className="text-slate-800">{String(v)}</strong> {humanize(k)}
          </span>
        ))}
      </div>
    );
  }

  // Nested relation object — show readable primary/secondary label
  if (typeof value === "object" && !Array.isArray(value)) {
    const resolved = extractRelationLabel(value as Record<string, unknown>);
    if (!resolved) return <span className="text-slate-300">—</span>;
    return (
      <div className="flex flex-col">
        <span className="font-medium text-slate-800">{resolved.primary}</span>
        {resolved.secondary && (
          <span className="text-xs text-slate-400">{resolved.secondary}</span>
        )}
      </div>
    );
  }

  if (Array.isArray(value)) {
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
        {value.length} item{value.length === 1 ? "" : "s"}
      </span>
    );
  }

  if (typeof value === "string" && isLongTextField(key)) {
    return (
      <p className="max-w-xs line-clamp-2 text-sm text-slate-600" title={value}>
        {value}
      </p>
    );
  }

  if (key === "title" || key === "name" || key === "fullName" || key === "firstName") {
    return <span className="font-semibold text-slate-900">{String(value)}</span>;
  }

  return <span className="text-slate-700">{String(value)}</span>;
}

const COLUMN_PRIORITY: Record<string, number> = {
  code: 1,
  sku: 1,
  invoice: 1,
  orderNumber: 1,
  user: 2,
  author: 2,
  employee: 2,
  name: 3,
  title: 3,
  firstName: 3,
  lastName: 4,
  caption: 4,
  product: 5,
  book: 5,
  thread: 5,
  post: 5,
  department: 6,
  job: 7,
  warehouse: 7,
  fromWarehouse: 7,
  toWarehouse: 8,
  location: 8,
  category: 8,
  publisher: 8,
  supplier: 8,
  brand: 9,
  status: 20,
  type: 20,
  isActive: 25,
  isRead: 25,
  _count: 30,
};

/**
 * Inspects a single sample row and generates clean, UX-friendly columns:
 * - Hides raw UUID `id` and foreign-key `*Id` columns (replaces with clean `#`).
 * - Orders primary identity columns first and metadata/status/counts cleanly.
 * - Formats currencies, dates, ratings, statuses, codes, and nested relations.
 */
export function createAutoColumns<T extends Record<string, unknown>>(
  sample: T,
): ColumnDef<T>[] {
  const keys = Object.keys(sample)
    .filter((key) => !isHiddenField(key))
    .filter((key) => !Array.isArray(sample[key]))
    .sort((a, b) => (COLUMN_PRIORITY[a] ?? 15) - (COLUMN_PRIORITY[b] ?? 15));

  const indexColumn: ColumnDef<T> = {
    id: "__index",
    header: "#",
    cell: ({ row }) => (
      <span className="font-medium tabular-nums text-slate-400">
        {row.index + 1}
      </span>
    ),
  };

  return [
    indexColumn,
    ...keys.map<ColumnDef<T>>((key) => ({
      accessorKey: key,
      header: humanize(key),
      cell: ({ row }) => renderValue(key, row.original[key as keyof T]),
    })),
  ];
}
