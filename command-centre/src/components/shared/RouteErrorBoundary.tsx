import { Home, RefreshCcw, TriangleAlert } from "lucide-react";
import {
  isRouteErrorResponse,
  useNavigate,
  useRouteError,
} from "react-router-dom";

import { PATHS } from "@/app/routes/paths";

export default function RouteErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();

  const message = isRouteErrorResponse(error)
    ? error.statusText || error.data
    : error instanceof Error
      ? error.message
      : "An unexpected error occurred.";

  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center px-6 text-center">
      <div className="cc-card flex max-w-lg flex-col items-center gap-5 p-8">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <TriangleAlert size={28} />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-extrabold text-slate-950">
            Something went wrong
          </h1>
          <p className="text-xs leading-relaxed text-slate-500">
            {String(message)}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <RefreshCcw size={14} />
            <span>Reload Page</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(PATHS.COMMANDCENTRE)}
            className="inline-flex items-center gap-2 rounded-full bg-[#0F2D6B] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#0A204E]"
          >
            <Home size={14} />
            <span>Back to Command Centre</span>
          </button>
        </div>
      </div>
    </div>
  );
}
