import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Zap } from "lucide-react";

import { PATHS } from "@/app/routes/paths";
import BrandTile from "@/components/shared/brand/BrandTile";
import type { BffActivity, WithApp } from "@/features/bff/types/bff.type";
import { timeAgo } from "@/features/reviews/utils/timeAgo";
import { getBrandTheme } from "@/lib/brand-theme.config";

import FeedPagination from "./FeedPagination";
import { useFeedPage } from "./useFeedPage";

interface LatestUpdatesProps {
  activities: WithApp<BffActivity>[];
}

export default function LatestUpdates({ activities }: LatestUpdatesProps) {
  const navigate = useNavigate();
  const { rows, pagination } = useFeedPage(activities, 3);

  return (
    <section className="cc-card flex min-w-0 flex-1 flex-col p-5">
      <div className="mb-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap size={16} className="text-[#FF6B00]" />
          <h2 className="text-sm font-bold text-slate-900">Latest Activity</h2>
        </div>

        <Link
          to={PATHS.MONITORING}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
        >
          <span>View All</span>
          <ArrowRight size={13} />
        </Link>
      </div>

      {activities.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">
          No recent activity events yet.
        </p>
      ) : (
        <div className="mb-2 min-h-[150px] space-y-1">
          {rows.map((item, idx) => {
            const brand = getBrandTheme(item.appId);
            return (
              <button
                key={`${item.appId}-${item.id ?? idx}`}
                type="button"
                onClick={() => navigate(`${PATHS.APPLICATIONS}/${item.appId}`)}
                className="flex w-full items-start justify-between gap-2.5 rounded-xl px-1 py-1.5 text-left transition-colors hover:bg-slate-50"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <BrandTile appId={item.appId} size="xs" className="mt-0.5" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-800">
                      {item.title || item.type || "Activity event"}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      {brand.name}
                      {item.description ? ` · ${item.description}` : ""}
                    </div>
                  </div>
                </div>

                <span className="shrink-0 text-[11px] text-slate-400">
                  {item.createdAt ? timeAgo(item.createdAt) : "just now"}
                </span>
              </button>
            );
          })}
        </div>
      )}
      <FeedPagination label="Latest Activity" {...pagination} />
    </section>
  );
}
