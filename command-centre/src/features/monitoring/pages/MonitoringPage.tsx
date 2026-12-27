import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Activity } from "lucide-react";

import BannerArt from "@/components/shared/BannerArt";
import Loading from "@/components/shared/Loading";
import ErrorState from "@/components/shared/state/ErrorState";
import { bffApi, bffQueryKeys } from "@/features/bff/api/bff.api";
import { useBffDashboard } from "@/features/bff/hooks/useBffDashboard";
import { useBffMonitoring } from "@/features/bff/hooks/useBffMonitoring";

import ApplicationsTable from "../components/ApplicationsTable";
import AuditLogsCard from "../components/AuditLogsCard";
import InfrastructureCard from "../components/InfrastructureCard";
import MonitoringStats from "../components/MonitoringStats";

export default function MonitoringPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useBffMonitoring();
  const { data: dashboard } = useBffDashboard();

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  const handleRefreshNow = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      await bffApi.refreshSnapshots(undefined, false);
      window.setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: bffQueryKeys.monitoring });
        void queryClient.invalidateQueries({ queryKey: bffQueryKeys.dashboard });
      }, 1500);
    } catch {
      // Handled by query error state if BFF is down
    } finally {
      window.setTimeout(() => setIsSyncing(false), 1200);
    }
  };

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      void queryClient.invalidateQueries({ queryKey: bffQueryKeys.monitoring });
      void queryClient.invalidateQueries({ queryKey: bffQueryKeys.dashboard });
    }, 30_000);
    return () => window.clearInterval(id);
  }, [autoRefresh, queryClient]);

  const apps = data?.applications ?? [];
  const deployedApps = apps.filter((a) => a.state !== "not-deployed");
  const warningCount = deployedApps.filter(
    (a) => a.state === "unknown" || Boolean(a.error && a.state === "online"),
  ).length;

  return (
    <div className="space-y-5">
      {/* HEADER BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-white/90 bg-white shadow-sm">
        <BannerArt image="monitoring" />

        <div className="relative flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#0F2D6B] text-white shadow-md shadow-[#0F2D6B]/25">
              <Activity size={25} />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Monitoring
              </h1>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Real-time health and performance of all applications,
                infrastructure, and services.
              </p>
            </div>
          </div>

          <div className="hidden w-[52%] shrink-0 items-center justify-between gap-6 lg:flex">
            <p className="font-script -rotate-3 whitespace-pre-line text-center text-2xl font-bold leading-none text-[#0F2D6B]">
              {"Stable Systems\nStronger Dreams"}
            </p>
            <div className="border-l border-white/30 pl-4 text-right text-[10px] font-bold tracking-wider text-white/95">
              <div>&ldquo;RELIABLE INFRASTRUCTURE</div>
              <div>BRIGHTER TOMORROW&rdquo;</div>
              <div className="mt-1 text-white/70">— VSG GROUP</div>
            </div>
          </div>
        </div>
      </section>

      {isLoading && <Loading label="Checking system health..." />}

      {!isLoading && isError && (
        <ErrorState description="Couldn't reach the Command Centre BFF. Start it with `npm run start:dev` and check VITE_BFF_URL." />
      )}

      {!isLoading && !isError && data && (
        <>
          {/* 5 TOP KPI CARDS */}
          <MonitoringStats
            total={data.summary.total}
            deployed={deployedApps.length}
            online={data.summary.online}
            warning={warningCount}
            offline={data.summary.offline}
            generatedAt={data.generatedAt}
            autoRefresh={autoRefresh}
            isSyncing={isSyncing}
            onToggleAutoRefresh={() => setAutoRefresh((prev) => !prev)}
            onRefreshNow={handleRefreshNow}
          />

          {/* 12 APP HEALTH GRID + ATTENTION REQUIRED / RECENT ACTIVITY */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-9">
              <ApplicationsTable applications={apps} />
            </div>
            <div className="xl:col-span-3">
              <AuditLogsCard
                applications={apps}
                activities={dashboard?.latestActivities ?? []}
              />
            </div>
          </div>

          {/* CORE / INFRASTRUCTURE / DEPLOYMENT HEALTH */}
          <InfrastructureCard
            monitoringApps={apps}
            dashboardApps={dashboard?.applications ?? []}
            generatedAt={data.generatedAt}
          />
        </>
      )}
    </div>
  );
}
