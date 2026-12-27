import { ChevronLeft, ChevronRight } from "lucide-react";

interface FeedPaginationProps {
  label: string;
  page: number;
  size: number;
  total: number;
  onChange: (page: number) => void;
}

export default function FeedPagination({ label, page, size, total, onChange }: FeedPaginationProps) {
  const pages = Math.ceil(total / size);
  if (!total) return null;

  const buttonStyle = "grid size-7 place-items-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35";

  return (
    <nav
      aria-label={label + " pagination"}
      className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs font-medium text-slate-500"
    >
      <span aria-live="polite" className="tabular-nums">
        {(page - 1) * size + 1}–{Math.min(page * size, total)} of {total}
      </span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Previous page" className={buttonStyle}
          disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft size={14} />
        </button>
        <span className="tabular-nums">{page} / {pages}</span>
        <button type="button" aria-label="Next page" className={buttonStyle}
          disabled={page >= pages} onClick={() => onChange(page + 1)}>
          <ChevronRight size={14} />
        </button>
      </div>
    </nav>
  );
}
