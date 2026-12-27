import { X } from "lucide-react";

interface DetailPanelHeaderProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export default function DetailPanelHeader({
  title,
  subtitle,
  onClose,
}: DetailPanelHeaderProps) {
  return (
    <div className="sticky top-0 z-10 border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">{title}</h2>
          {subtitle && (
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              {subtitle}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close detail panel"
          className="rounded-xl border border-slate-200/80 bg-slate-50 p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
