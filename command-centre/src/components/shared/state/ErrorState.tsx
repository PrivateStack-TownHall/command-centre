import { TriangleAlert } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  description?: string;
}

export default function ErrorState({
  title = "Connection Issue",
  description = "An unexpected error occurred while loading data.",
}: ErrorStateProps) {
  return (
    <div className="cc-card flex min-h-[260px] flex-col items-center justify-center border-rose-200/70 p-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
        <TriangleAlert size={26} />
      </div>

      <h3 className="mt-3.5 text-base font-extrabold text-rose-700">{title}</h3>

      <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
        {description}
      </p>
    </div>
  );
}
