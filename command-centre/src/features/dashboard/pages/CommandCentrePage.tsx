import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, BarChart3 } from "lucide-react";

import { PATHS } from "@/app/routes/paths";
import BannerArt from "@/components/shared/BannerArt";
import Loading from "@/components/shared/Loading";
import EmptyState from "@/components/shared/state/EmptyState";
import ErrorState from "@/components/shared/state/ErrorState";
import { prefetchCrossAppFeeds } from "@/features/applications/utils/prefetch-application";
import { useBffDashboard } from "@/features/bff/hooks/useBffDashboard";
import { toCommandCentreApplications } from "@/features/bff/utils/to-command-centre";

import ApiDirectory from "../components/ApiDirectory";
import ApplicationsOverview from "../components/ApplicationsOverview";
import DashboardCards from "../components/DashboardCards";
import LatestUpdates from "../components/LatestUpdates";
import RecentOrders from "../components/RecentOrders";
import RecentReviews from "../components/RecentReviews";
import SystemStatusCard from "../components/SystemStatusCard";

export default function CommandCentrePage() {
  const navigate = useNavigate();
  const { data, isLoading, isError } = useBffDashboard();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!data) return;
    const timer = window.setTimeout(() => {
      prefetchCrossAppFeeds(queryClient);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [data, queryClient]);

  const applications = useMemo(
    () => (data ? toCommandCentreApplications(data) : []),
    [data],
  );

  return (
    <div className="space-y-5">
      {/* HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-white/90 bg-white shadow-sm">
        <BannerArt image="dashboard" lightEdge />

        <div className="relative flex flex-col justify-between gap-6 px-6 py-7 sm:px-9 sm:py-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">
              WELCOME BACK, VINCENT
            </p>

            <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Command Centre
              <span className="mt-0.5 block bg-gradient-to-r from-[#2563EB] to-[#8B5CF6] bg-clip-text text-2xl font-extrabold text-transparent sm:text-3xl">
                API Core Analytics
              </span>
            </h1>

            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Central visibility across 12 applications. Monitor, analyze and
              scale your ecosystem from one unified control plane.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(PATHS.ECOSYSTEM_MAP)}
                className="inline-flex items-center gap-2 rounded-full bg-[#0F2D6B] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-[#0F2D6B]/20 transition-all hover:bg-[#0A204E]"
              >
                <span>Explore Ecosystem</span>
                <ArrowRight size={14} />
              </button>

              <button
                type="button"
                onClick={() => navigate(PATHS.MONITORING)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-5 py-2.5 text-xs font-bold text-slate-800 shadow-xs transition-all hover:border-slate-300 hover:bg-white"
              >
                <BarChart3 size={14} className="text-[#2563EB]" />
                <span>View Reports</span>
              </button>
            </div>
          </div>

          {/* Right Editorial Callout */}
          <div className="hidden w-[52%] shrink-0 items-center justify-between gap-10 lg:flex">
            <div className="border-l-2 border-[#0F2D6B]/20 pl-4">
              <p className="text-[11px] font-extrabold uppercase leading-snug tracking-[0.18em] text-[#0F2D6B]">
                DATA
                <br />
                INTO
                <br />
                OPPORTUNITIES
              </p>
              <div className="mt-2 h-0.5 w-12 rounded-full bg-[#FF6B00]" />
            </div>

            <div className="pr-2 text-right [text-shadow:0_0_5px_white,0_0_10px_white]">
              <p className="font-script -rotate-3 whitespace-pre-line text-center text-2xl font-bold leading-[1.08] text-[#0F2D6B]">
                {"Build\nConnect\nScale\nTogether"}
              </p>
              <div className="mt-2 h-1 w-20 mx-auto rounded-full bg-gradient-to-r from-[#FF6B00] to-amber-400" />
              <p className="mt-3 text-[10px] font-extrabold tracking-[0.18em] text-slate-700">
                VSG GROUP
              </p>
              <p className="text-[9px] font-semibold tracking-wider text-slate-800">
                ONE GROUP · ONE VISION · ENDLESS IMPACT
              </p>
            </div>
          </div>
        </div>
      </section>

      {isLoading && <Loading label="Loading dashboard..." />}

      {!isLoading && isError && (
        <ErrorState description="Couldn't reach the Command Centre BFF. Start it with `npm run start:dev` and check VITE_BFF_URL." />
      )}

      {!isLoading && !isError && (!data || applications.length === 0) && (
        <EmptyState description="No application data available right now." />
      )}

      {!isLoading && !isError && data && applications.length > 0 && (
        <>
          {/* 4 KPI SPARKLINE CARDS */}
          <DashboardCards dashboard={data} />

          {/* MAIN 3-COLUMN ANALYTICS GRID */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="min-w-0 xl:col-span-5">
              <RecentOrders orders={data.latestOrders} />
            </div>

            <div className="min-w-0 xl:col-span-4">
              <RecentReviews reviews={data.latestReviews} />
            </div>

            <div className="grid min-w-0 gap-5 md:grid-cols-2 xl:col-span-3 xl:flex xl:flex-col">
              <SystemStatusCard applications={data.applications} />
              <LatestUpdates activities={data.latestActivities} />
            </div>
          </div>

          <ApiDirectory applications={data.applications} />

          <ApplicationsOverview applications={applications} />
        </>
      )}
    </div>
  );
}
