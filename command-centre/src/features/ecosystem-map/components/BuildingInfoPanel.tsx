import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Database,
  ExternalLink,
  Layers,
  X,
} from "lucide-react";

import BrandTile from "@/components/shared/brand/BrandTile";
import DetailPanel from "@/components/shared/detail-panel/DetailPanel";
import {
  APPLICATION_CONFIG,
  type ApplicationId,
} from "@/features/applications/config/application.config";
import type { BffApplication } from "@/features/bff/types/bff.type";
import { CORE_GROUP_THEMES, getBrandTheme } from "@/lib/brand-theme.config";

interface BuildingInfoPanelProps {
  appId: string | null;
  bffApp?: BffApplication;
  onClose: () => void;
}

function extractStatPairs(
  stats: Record<string, unknown> | null | undefined,
): Array<{ label: string; value: number }> {
  if (!stats) return [];
  const pairs: Array<{ label: string; value: number }> = [];
  for (const [key, val] of Object.entries(stats)) {
    if (key === "application" || key === "latest") continue;
    if (val && typeof val === "object" && "total" in val) {
      const total = Number((val as { total?: unknown }).total);
      if (Number.isFinite(total)) {
        pairs.push({
          label: key.charAt(0).toUpperCase() + key.slice(1),
          value: total,
        });
      }
    }
  }
  return pairs.slice(0, 4);
}

export default function BuildingInfoPanel({
  appId,
  bffApp,
  onClose,
}: BuildingInfoPanelProps) {
  const config = appId ? APPLICATION_CONFIG[appId as ApplicationId] : undefined;
  const brand = appId ? getBrandTheme(appId) : undefined;
  const core = brand ? CORE_GROUP_THEMES[brand.coreGroup] : undefined;

  const isDeployed = Boolean(config?.app.url?.trim());
  const isOnline = isDeployed && bffApp?.health?.status === "UP";
  const statPairs = extractStatPairs(bffApp?.stats);

  return (
    <DetailPanel isOpen={!!config && !!brand}>
      {config && brand && core && (
        <div className="flex h-full flex-col justify-between">
          <div>
            {/* Branded Mini Hero Header */}
            <div
              className="relative overflow-hidden border-b border-slate-200/80 p-5"
              style={{ background: brand.bannerGradient }}
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(115deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.86) 65%, rgba(15,23,42,0.2) 100%)",
                }}
              />

              <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <BrandTile
                    appId={brand.id}
                    size="lg"
                    status={
                      !isDeployed
                        ? "not-deployed"
                        : isOnline
                          ? "online"
                          : "offline"
                    }
                  />
                  <div>
                    <span
                      className="inline-block rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: core.softBg,
                        color: core.color,
                      }}
                    >
                      {core.label}
                    </span>
                    <h2 className="mt-1 text-lg font-extrabold text-slate-950">
                      {brand.name}
                    </h2>
                    <p
                      className="text-xs font-bold"
                      style={{ color: brand.accentDark }}
                    >
                      {brand.platformTitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close building inspector"
                  className="rounded-xl border border-slate-200/80 bg-white/90 p-1.5 text-slate-500 transition-colors hover:bg-white hover:text-slate-900"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="space-y-4 p-5">
              <div>
                <p className="text-xs font-extrabold text-slate-900">
                  {brand.headline}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  {brand.subtitle}
                </p>
              </div>

              {/* Telemetry Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <Database size={12} />
                    <span>Database</span>
                  </div>
                  <div
                    className={`mt-1 text-xs font-extrabold ${
                      !isDeployed
                        ? "text-slate-400"
                        : bffApp?.health?.database === "CONNECTED"
                          ? "text-emerald-600"
                          : "text-slate-700"
                    }`}
                  >
                    {!isDeployed
                      ? "Blueprint"
                      : (bffApp?.health?.database ?? "CONNECTED")}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <Activity size={12} />
                    <span>Response</span>
                  </div>
                  <div className="mt-1 font-data text-xs font-extrabold text-slate-900">
                    {!isDeployed
                      ? "—"
                      : bffApp?.health?.latencyMs
                        ? `${bffApp.health.latencyMs} ms`
                        : "Live"}
                  </div>
                </div>
              </div>

              {/* Live BFF Metrics */}
              {statPairs.length > 0 && (
                <div>
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Live Snapshot Counts
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {statPairs.map((pair) => (
                      <div
                        key={pair.label}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs shadow-2xs"
                      >
                        <span className="text-slate-500">{pair.label}</span>
                        <span className="font-data font-extrabold text-slate-900">
                          {pair.value.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Modules */}
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <Layers size={12} />
                  <span>Workspace Tabs ({config.resources.length})</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {config.resources.map((resource) => {
                    const RIcon = resource.icon;
                    return (
                      <span
                        key={resource.key}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
                      >
                        <RIcon size={12} style={{ color: brand.color }} />
                        {resource.label}
                      </span>
                    );
                  })}
                </div>
              </div>

              {!isDeployed && (
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs text-amber-800">
                  Booking Core blueprint — set{" "}
                  <code className="font-bold">
                    VITE_{brand.id.replace(/-/g, "_").toUpperCase()}_URL
                  </code>{" "}
                  in <code className="font-bold">.env</code> when deployed.
                </div>
              )}
            </div>
          </div>

          {/* Actions Footer */}
          <div className="space-y-2 border-t border-slate-100 bg-slate-50/50 p-4">
            <Link
              to={config.app.path}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-95"
              style={{ backgroundColor: brand.color }}
            >
              <span>Open {brand.name} Workspace</span>
              <ArrowRight size={14} />
            </Link>

            {isDeployed && (
              <a
                href={`${config.app.url.replace(/\/+$/, "")}${config.docsEndpoint ?? "/api"}`}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <span>Open API Swagger</span>
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        </div>
      )}
    </DetailPanel>
  );
}
