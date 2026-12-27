import { memo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ApplicationPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function ApplicationPagination({
  page,
  totalPages,
  onPageChange,
}: ApplicationPaginationProps) {
  if (totalPages <= 1) return null;

  const visiblePages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, start + 4);
  for (let p = Math.max(1, end - 4); p <= end; p += 1) {
    visiblePages.push(p);
  }

  return (
    <div className="cc-card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
      <div className="font-semibold text-slate-500">
        Page <span className="font-data font-extrabold text-slate-800">{page}</span> of{" "}
        <span className="font-data font-extrabold text-slate-800">{totalPages}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={13} />
          <span>Previous</span>
        </button>

        {visiblePages.map((currentPage) => (
          <button
            key={currentPage}
            type="button"
            onClick={() => onPageChange(currentPage)}
            className={`h-8 min-w-8 rounded-xl px-2 font-data font-extrabold transition-colors ${
              page === currentPage
                ? "bg-[#0F2D6B] text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {currentPage}
          </button>
        ))}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Next</span>
          <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}

export default memo(ApplicationPagination);
