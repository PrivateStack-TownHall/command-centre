import { useCallback, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Tabs as TabsPrimitive } from "radix-ui";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  Activity,
  Crown,
  Database,
  Download,
  ExternalLink,
  Heart,
  LayoutGrid,
  List,
  Lock,
  MessageCircle,
  Search,
  Sparkles,
} from "lucide-react";

import { PATHS } from "@/app/routes/paths";
import BannerArt from "@/components/shared/BannerArt";
import BrandTile from "@/components/shared/brand/BrandTile";
import DetailPanel from "@/components/shared/detail-panel/DetailPanel";
import DetailPanelHeader from "@/components/shared/detail-panel/DetailPanelHeader";
import Loading from "@/components/shared/Loading";
import EmptyState from "@/components/shared/state/EmptyState";
import ErrorState from "@/components/shared/state/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useBffDashboard } from "@/features/bff/hooks/useBffDashboard";
import { CORE_GROUP_THEMES, getBrandTheme } from "@/lib/brand-theme.config";
import { downloadCsv } from "@/lib/export-csv";

import type { ResourceParams } from "../api/resource.api";
import {
  createAutoColumns,
  exportValue,
  humanize,
  isHiddenField,
  renderValue,
} from "../columns/createAutoColumns";
import ApplicationPagination from "../components/ApplicationPagination";
import {
  APPLICATION_CONFIG,
  type ApplicationId,
  type ResourceConfig,
} from "../config/application.config";
import { useApplicationResource } from "../hooks/useApplicationResource";
import { useApplicationStats } from "../hooks/useApplicationStats";
import ResourceTab from "../tabs/ResourceTab";
import {
  buildResourceParams,
  filterRowsBySearch,
  getResourceRows,
} from "../utils/resource-query";
import { buildStatCards } from "../utils/stat-cards";

const ITEMS_PER_PAGE = 10;
const NO_RESOURCES: ResourceConfig[] = [];
const NO_ROWS: unknown[] = [];
const COUNT_ONLY_PARAMS: ResourceParams = { page: 1, limit: 1 };

const DEFAULT_FILTERS = {
  search: "",
  categoryId: "",
  sort: "createdAt",
  order: "desc",
};

const CHART_PALETTE = [
  "#2563EB",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#F97316",
];

function pickTitleFromRow(row: Record<string, unknown>): string {
  for (const key of [
    "name",
    "title",
    "fullName",
    "orderNumber",
    "invoice",
    "book",
    "warehouseName",
    "city",
    "action",
    "body",
    "code",
    "sku",
    "caption",
    "content",
    "message",
    "email",
    "slug",
  ]) {
    const val = row[key];
    if (typeof val === "string" && val.trim()) {
      const clean = val.trim();
      return clean.length > 48 ? `${clean.slice(0, 45)}...` : clean;
    }
  }
  if (row.firstName && typeof row.firstName === "string") {
    return `${row.firstName} ${typeof row.lastName === "string" ? row.lastName : ""}`.trim();
  }
  for (const relKey of ["order", "user", "author", "employee", "product", "book"]) {
    const rel = row[relKey];
    if (rel && typeof rel === "object") {
      const rec = rel as Record<string, unknown>;
      const relTitle = rec.fullName ?? rec.name ?? rec.title ?? rec.orderNumber;
      if (typeof relTitle === "string" && relTitle.trim()) {
        return relTitle.trim();
      }
    }
  }
  return "Record";
}

function pickSubtitleFromRow(row: Record<string, unknown>): string {
  const primaryTitle = pickTitleFromRow(row);
  for (const key of ["description", "caption", "content", "comment", "summary", "author", "genre", "product", "status", "streetAddress", "entity"]) {
    const v = row[key];
    if (typeof v === "string" && v.trim() && v.trim() !== primaryTitle) {
      return v.trim();
    }
  }
  for (const relKey of ["author", "user", "employee", "department", "job", "publisher"]) {
    const rel = row[relKey];
    if (rel && typeof rel === "object") {
      const rec = rel as Record<string, unknown>;
      const label = rec.fullName ?? rec.name ?? rec.title;
      if (typeof label === "string" && label.trim() && label.trim() !== primaryTitle) {
        return label.trim();
      }
    }
  }
  if (row.price !== undefined && row.price !== null) {
    const n = Number(row.price);
    if (Number.isFinite(n)) return `Rp ${n.toLocaleString("id-ID")}`;
  }
  if (
    row.category &&
    typeof row.category === "object" &&
    row.category !== null &&
    "name" in row.category
  ) {
    return String((row.category as { name?: unknown }).name ?? "");
  }
  return "Live database record";
}

function pickCategoryBadge(row: Record<string, unknown>): string | null {
  for (const key of ["category", "genre", "department", "job", "warehouse"]) {
    const obj = row[key];
    if (obj && typeof obj === "object") {
      const rec = obj as Record<string, unknown>;
      const label = rec.name ?? rec.title;
      if (typeof label === "string" && label.trim()) return label.trim();
    }
  }
  if (typeof row.status === "string" && row.status.trim()) {
    return row.status.trim();
  }
  return null;
}

function pickImageFromRow(row: Record<string, unknown>): string | null {
  for (const key of ["imageUrl", "coverUrl", "avatarUrl", "thumbnailUrl", "photoUrl"]) {
    const v = row[key];
    if (typeof v === "string" && v.startsWith("http")) return v;
  }
  if (Array.isArray(row.images) && row.images.length > 0) {
    const first = row.images[0] as Record<string, unknown>;
    if (
      first &&
      typeof first.imageUrl === "string" &&
      first.imageUrl.startsWith("http")
    ) {
      return first.imageUrl;
    }
  }
  return null;
}

function pickEngagementCounts(row: Record<string, unknown>): {
  likes?: number;
  comments?: number;
} {
  const countObj =
    row._count && typeof row._count === "object"
      ? (row._count as Record<string, unknown>)
      : null;
  const likes =
    typeof row.likesCount === "number"
      ? row.likesCount
      : typeof countObj?.likes === "number"
        ? (countObj.likes as number)
        : undefined;
  const comments =
    typeof row.commentsCount === "number"
      ? row.commentsCount
      : typeof countObj?.comments === "number"
        ? (countObj.comments as number)
        : undefined;
  return { likes, comments };
}

function extractRowCategoryId(
  row: Record<string, unknown>,
  paramName: string,
): string | null {
  const direct = row[paramName];
  if (direct !== undefined && direct !== null) return String(direct);
  const relKey = paramName.replace(/Id$/, "");
  const rel = row[relKey];
  if (rel && typeof rel === "object" && "id" in rel) {
    const id = (rel as { id?: unknown }).id;
    if (id !== undefined && id !== null) return String(id);
  }
  return null;
}

function SafeCardImage({
  src,
  alt,
  appId,
}: {
  src: string;
  alt: string;
  appId: string;
}) {
  const [failed, setFailed] = useState(false);
  const brand = getBrandTheme(appId);

  if (failed) {
    return (
      <div
        className="mb-3 flex h-40 w-full items-center justify-center rounded-xl"
        style={{ background: brand.bannerGradient }}
      >
        <BrandTile appId={appId} size="lg" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="mb-3 h-40 w-full rounded-xl object-cover"
    />
  );
}

function ApplicationPageContent({ appId }: { appId: string | undefined }) {
  const isValidAppId = !!appId && appId in APPLICATION_CONFIG;
  const config = isValidAppId
    ? APPLICATION_CONFIG[appId as ApplicationId]
    : undefined;

  const safeAppId = config ? (appId as string) : "";
  const brand = getBrandTheme(safeAppId);

  const resources = config?.resources ?? NO_RESOURCES;
  const firstOpenResource =
    resources.find((r) => !r.requiresAuth) ?? resources[0];

  const [activeTab, setActiveTab] = useState(firstOpenResource?.key ?? "");
  const [search, setSearch] = useState(DEFAULT_FILTERS.search);
  const [categoryId, setCategoryId] = useState(DEFAULT_FILTERS.categoryId);
  const [sort, setSort] = useState(DEFAULT_FILTERS.sort);
  const [order, setOrder] = useState(DEFAULT_FILTERS.order);
  const [viewMode, setViewMode] = useState<"table" | "grid">(
    brand.defaultView ?? "table",
  );
  const [pageByResource, setPageByResource] = useState<Record<string, number>>(
    {},
  );
  const [selectedParentId, setSelectedParentId] = useState<
    string | number | null
  >(null);

  const baseUrl = (config?.app.url ?? "").trim();
  const isDeployed = baseUrl.length > 0;

  const { data: bffDashboard } = useBffDashboard();
  const bffApp = useMemo(
    () => bffDashboard?.applications.find((a) => a.id === safeAppId),
    [bffDashboard, safeAppId],
  );

  const activeResource = useMemo(
    () =>
      resources.find((r) => r.key === activeTab && !r.requiresAuth) ??
      firstOpenResource,
    [resources, activeTab, firstOpenResource],
  );

  const page = pageByResource[activeTab] ?? 1;

  const queryParams = useMemo(
    () =>
      buildResourceParams(activeResource, {
        search,
        categoryId,
        sort,
        order,
        page,
        limit: ITEMS_PER_PAGE,
      }),
    [activeResource, search, categoryId, sort, order, page],
  );

  const hasServerSearch = !!activeResource?.params?.search;
  const categoryFilter = activeResource?.params?.category;

  const resourceQuery = useApplicationResource(
    safeAppId,
    baseUrl,
    activeResource?.endpoint ?? "",
    queryParams,
    {
      enabled:
        !!config &&
        isDeployed &&
        !!activeResource &&
        !activeResource.requiresAuth,
    },
  );

  const categoryOptionsResource = categoryFilter
    ? resources.find((r) => r.key === categoryFilter.optionsFrom)
    : undefined;
  const categoriesQuery = useApplicationResource<{
    id: number | string;
    name: string;
  }>(
    safeAppId,
    baseUrl,
    categoryOptionsResource?.endpoint ?? "",
    undefined,
    { enabled: !!config && isDeployed && !!categoryOptionsResource },
  );

  const statsQuery = useApplicationStats(
    safeAppId,
    baseUrl,
    config?.statsEndpoint,
    { enabled: !!config && isDeployed },
  );

  const countOnlyResource = resources.find(
    (r) => r.paginated && !r.statsKey && !r.requiresAuth,
  );
  const countOnlyQuery = useApplicationResource(
    safeAppId,
    baseUrl,
    countOnlyResource?.endpoint ?? "",
    COUNT_ONLY_PARAMS,
    { enabled: !!config && isDeployed && !!countOnlyResource },
  );

  const queryClient = useQueryClient();

  const detailConfig = config?.detail;
  const detailEnabled =
    !!detailConfig && isDeployed && selectedParentId !== null;

  const detailQuery = useApplicationResource<Record<string, unknown>>(
    safeAppId,
    baseUrl,
    detailConfig && selectedParentId !== null
      ? detailConfig.endpoint(selectedParentId)
      : "",
    undefined,
    { enabled: detailEnabled },
  );

  const resetPage = useCallback(() => {
    setPageByResource((prev) => ({ ...prev, [activeTab]: 1 }));
  }, [activeTab]);

  const handleTabChange = useCallback(
    (value: string) => {
      if (resources.find((r) => r.key === value)?.requiresAuth) return;
      setActiveTab(value);
      setSelectedParentId(null);
      setSearch(DEFAULT_FILTERS.search);
      setCategoryId(DEFAULT_FILTERS.categoryId);
      setSort(DEFAULT_FILTERS.sort);
      setOrder(DEFAULT_FILTERS.order);
      if (brand.defaultView === "grid" && value === firstOpenResource?.key) {
        setViewMode("grid");
      } else {
        setViewMode("table");
      }
      setPageByResource((prev) => ({ ...prev, [value]: 1 }));
    },
    [resources, brand.defaultView, firstOpenResource?.key],
  );

  const handleRowClick = useCallback(
    (row: unknown) => {
      if (!detailConfig) return;
      const id = (row as { id?: string | number })?.id;
      if (id !== undefined) setSelectedParentId(id);
    },
    [detailConfig],
  );

  const rawData = useMemo(
    () => getResourceRows(resourceQuery.data?.data ?? NO_ROWS, activeResource?.relation),
    [resourceQuery.data?.data, activeResource?.relation],
  );
  const firstRow = rawData[0] as Record<string, unknown> | undefined;

  const visibleRows = useMemo(
    () => (hasServerSearch ? rawData : filterRowsBySearch(rawData, search)),
    [hasServerSearch, rawData, search],
  );

  const categoryCounts = useMemo(() => {
    if (!categoryFilter) return new Map<string, number>();
    const map = new Map<string, number>();
    for (const r of visibleRows as Record<string, unknown>[]) {
      const relations = categoryFilter.param === "genreId" && Array.isArray(r.genres)
        ? r.genres
        : [r];
      for (const relation of relations) {
        const cid = extractRowCategoryId(relation, categoryFilter.param);
        if (cid) map.set(cid, (map.get(cid) ?? 0) + 1);
      }
    }
    return map;
  }, [visibleRows, categoryFilter]);

  const columns = useMemo<ColumnDef<Record<string, unknown>>[]>(() => {
    if (activeResource?.columns) {
      return activeResource.columns as ColumnDef<Record<string, unknown>>[];
    }
    if (!firstRow) return [];
    return createAutoColumns(firstRow);
  }, [activeResource, firstRow]);

  if (!config || !activeResource) {
    return <Navigate to={PATHS.APPLICATIONS} replace />;
  }

  const coreTheme = CORE_GROUP_THEMES[brand.coreGroup];

  const paginatedData = activeResource.paginated
    ? visibleRows
    : visibleRows.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const totalPages = activeResource.paginated
    ? (resourceQuery.data?.meta?.totalPages ?? 1)
    : Math.ceil(visibleRows.length / ITEMS_PER_PAGE) || 1;

  const isRowClickable =
    !!detailConfig && activeTab === detailConfig.parentResourceKey;

  const listQueryKey = (resource: ResourceConfig) => [
    "resource",
    safeAppId,
    resource.endpoint,
    buildResourceParams(resource, {
      ...DEFAULT_FILTERS,
      page: 1,
      limit: ITEMS_PER_PAGE,
    }),
  ];

  const statCards = buildStatCards(resources, {
    stats:
      statsQuery.data ??
      (bffApp?.stats as Record<string, unknown> | undefined),
    isStatsLoading: isDeployed && statsQuery.isLoading && !bffApp?.stats,
    countOnlyKey: countOnlyResource?.key,
    countOnlyTotal: countOnlyQuery.data?.meta?.total,
    isCountOnlyLoading: isDeployed && countOnlyQuery.isLoading,
    getLoadedRowCount: (resource) => {
      const rows = queryClient.getQueryData<{ data: unknown[] }>(listQueryKey(resource))?.data;
      return rows && getResourceRows(rows, resource.relation).length;
    },
    isLoadingRows: (resource) =>
      isDeployed &&
      queryClient.getQueryState(listQueryKey(resource))?.status === "pending",
  });

  const categories = categoriesQuery.data?.data ?? [];
  const resourceTotal = statCards.find((card) => card.key === activeTab)?.count ??
    (categoryId || search.trim() ? null : resourceQuery.data?.meta?.total ?? rawData.length);
  const distributionData = statCards
    .filter((c) => typeof c.count === "number" && c.count > 0)
    .slice(0, 6)
    .map((c, idx) => ({
      name: c.label,
      value: c.count as number,
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
    }));

  const totalResourceRecords = distributionData.reduce(
    (s, d) => s + d.value,
    0,
  );

  const spotlightRow = visibleRows[0] as Record<string, unknown> | undefined;
  const recentRows = (visibleRows as Record<string, unknown>[]).slice(0, 4);
  const isOnline = !isDeployed
    ? false
    : bffApp?.health
      ? bffApp.health.status === "UP"
      : !resourceQuery.isError;

  const hasLeftRail =
    (!!categoryFilter && categories.length > 0) || Boolean(bffApp?.health);
  const hasRightRail = recentRows.length > 0 || distributionData.length > 1;

  const centerColClass =
    hasLeftRail && hasRightRail
      ? "xl:col-span-7"
      : hasLeftRail || hasRightRail
        ? "xl:col-span-9"
        : "xl:col-span-12";

  const handleExportCsv = () => {
    if (visibleRows.length === 0) return;
    const sample = visibleRows[0] as Record<string, unknown>;
    const keys = Object.keys(sample).filter(
      (k) => !isHiddenField(k) && !Array.isArray(sample[k]) && k !== "_count",
    );
    if (keys.length === 0) return;
    downloadCsv(
      `${safeAppId}-${activeResource.key}.csv`,
      keys.map(humanize),
      (visibleRows as Record<string, unknown>[]).map((row) =>
        keys.map((k) => exportValue(row[k])),
      ),
    );
  };

  return (
    <div className="space-y-5">
      {/* BREADCRUMB */}
      <nav className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link
          to={PATHS.APPLICATIONS}
          className="hover:text-[#0F2D6B] hover:underline"
        >
          Applications
        </Link>
        <span>&gt;</span>
        <span className="text-slate-900">{brand.name}</span>
      </nav>

      {/* BRANDED HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-white/90 bg-white shadow-sm">
        <BannerArt image={brand.id} />

        <div className="relative flex flex-col justify-between gap-6 px-6 py-6 sm:px-8 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4 sm:items-center">
            <BrandTile appId={safeAppId} size="xl" />

            <div className="max-w-xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                  {brand.name}
                </h1>

                {!isDeployed ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                    <span className="h-2 w-2 rounded-full bg-slate-500" />
                    Template Blueprint
                  </span>
                ) : isOnline ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Online
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    Offline
                  </span>
                )}

                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: coreTheme.softBg,
                    color: coreTheme.color,
                  }}
                >
                  {coreTheme.label}
                </span>
              </div>

              <p
                className="mt-0.5 text-xs font-bold sm:text-sm"
                style={{ color: brand.accentDark }}
              >
                {brand.platformTitle}
              </p>

              <p className="mt-1.5 text-xs font-extrabold text-slate-900 sm:text-sm">
                {brand.headline}
              </p>
              <p className="text-xs text-slate-600">{brand.subtitle}</p>
            </div>
          </div>

          {/* Right Script Tagline & Brand Pillars */}
          <div className="hidden w-[52%] shrink-0 items-center justify-between gap-7 lg:flex">
            <p
              className="font-script -rotate-3 whitespace-pre-line text-center text-2xl font-bold leading-[1.06] drop-shadow-xs"
              style={{ color: brand.accentDark }}
            >
              {brand.scriptTagline}
            </p>

            <div className="border-l border-white/40 pl-5 text-right">
              <div className="text-xs font-extrabold tracking-[0.2em] text-white drop-shadow">
                {brand.name.toUpperCase()}
              </div>
              <div className="mt-1.5 space-y-0.5">
                {brand.brandPillars.map((pillar) => (
                  <div
                    key={pillar}
                    className="text-[10px] font-bold tracking-[0.16em] text-white/90 drop-shadow-xs"
                  >
                    {pillar}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* RESOURCE TABS + WORKSPACE */}
      <TabsPrimitive.Root
        value={activeResource.key}
        onValueChange={handleTabChange}
        activationMode="manual"
        className="space-y-5"
      >
        {/* PILL RESOURCE NAVIGATION BAR */}
        <div className="cc-card flex flex-wrap items-center justify-between gap-3 p-2.5">
          <TabsPrimitive.List
            aria-label={`${brand.name} resources`}
            className="flex min-w-0 basis-full flex-wrap items-center gap-1.5 lg:flex-1"
          >
            {statCards.map((card) => {
              const Icon = card.icon;
              const isActive = activeResource.key === card.key;
              return (
                <TabsPrimitive.Trigger
                  key={card.key}
                  value={card.key}
                  disabled={card.locked}
                  title={
                    card.locked
                      ? `${card.label} requires authenticated admin access`
                      : card.label
                  }
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                    card.locked
                      ? "cursor-not-allowed text-slate-400 opacity-65"
                      : isActive
                        ? "text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                  style={
                    isActive
                      ? {
                          backgroundColor: brand.color,
                          boxShadow: `0 6px 14px -4px ${brand.color}66`,
                        }
                      : undefined
                  }
                >
                  <Icon size={14} />
                  <span>{card.label}</span>
                  {card.locked ? (
                    <Lock size={11} />
                  ) : typeof card.count === "number" ? (
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-data text-[10px] font-extrabold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {card.count}
                    </span>
                  ) : null}
                </TabsPrimitive.Trigger>
              );
            })}
          </TabsPrimitive.List>

          <div className="flex shrink-0 items-center gap-2">
            {isDeployed && visibleRows.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Download size={13} />
                <span>Export CSV</span>
              </button>
            )}

            {isDeployed && (
              <a
                href={`${baseUrl.replace(/\/+$/, "")}${config.docsEndpoint ?? "/api"}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F2D6B] px-3.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#0A204E]"
              >
                <span>Open API Docs</span>
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        </div>

        {/* 4 KPI CARDS + 1 BRAND SPOTLIGHT CARD */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {statCards.slice(0, 4).map((card) => {
            const Icon = card.icon;
            const active = activeResource.key === card.key;
            return (
              <button
                key={card.key}
                type="button"
                disabled={card.locked}
                onClick={() => !card.locked && handleTabChange(card.key)}
                className={`cc-card flex items-center justify-between gap-3 p-4 text-left transition-all ${
                  card.locked
                    ? "cursor-not-allowed opacity-75"
                    : "hover:-translate-y-0.5 hover:shadow-md"
                } ${active ? "ring-2 ring-offset-1" : ""}`}
                style={
                  active
                    ? ({
                        "--tw-ring-color": brand.color,
                      } as React.CSSProperties)
                    : undefined
                }
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${brand.color}16`,
                      color: brand.color,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                      <span>Total {card.label}</span>
                      {card.locked && <Lock size={11} />}
                    </div>
                    {card.isCountLoading ? (
                      <Skeleton className="mt-1 h-6 w-12 bg-slate-200" />
                    ) : (
                      <div className="mt-0.5 font-data text-2xl font-extrabold text-slate-900">
                        {typeof card.count === "number"
                          ? card.count.toLocaleString()
                          : isDeployed
                            ? "—"
                            : "0"}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}

          {/* Brand Spotlight Card */}
          <div
            className="flex flex-col justify-between rounded-2xl p-4 text-white shadow-sm"
            style={{
              background: `linear-gradient(135deg, ${brand.color} 0%, ${brand.accentDark} 100%)`,
            }}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-white/85">
              <Crown size={13} className="text-amber-300" />
              <span>
                {spotlightRow
                  ? `Featured ${activeResource.label}`
                  : brand.category}
              </span>
            </div>
            <div className="mt-1 truncate text-base font-extrabold">
              {spotlightRow ? pickTitleFromRow(spotlightRow) : brand.name}
            </div>
            <div className="mt-1 truncate text-xs text-white/80">
              {spotlightRow
                ? pickSubtitleFromRow(spotlightRow)
                : brand.platformTitle}
            </div>
          </div>
        </div>

        {/* TEMPLATE BLUEPRINT STATE FOR UNDEPLOYED APPS */}
        {!isDeployed ? (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <aside className="space-y-4 xl:col-span-3">
              <section className="cc-card p-4">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Planned Modules
                </h3>
                <div className="mt-3 space-y-2">
                  {resources.map((res, idx) => {
                    const RIcon = res.icon;
                    return (
                      <div
                        key={res.key}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span className="flex items-center gap-2 font-semibold text-slate-700">
                          <RIcon
                            size={14}
                            style={{
                              color:
                                CHART_PALETTE[idx % CHART_PALETTE.length],
                            }}
                          />
                          {res.label}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {res.endpoint}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </aside>

            <section className="cc-card flex flex-col items-center justify-center p-8 text-center xl:col-span-9">
              <div
                className="flex h-13 w-13 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: `${brand.color}18`,
                  color: brand.color,
                }}
              >
                <Sparkles size={24} />
              </div>
              <h2 className="mt-3.5 text-lg font-extrabold text-slate-900">
                {brand.name} — {brand.platformTitle}
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-slate-600">
                {brand.name} is pre-wired in the Command Centre design system
                with columns, filters, and SWR caching for{" "}
                <span className="font-semibold text-slate-800">
                  {resources.map((r) => r.label).join(", ")}
                </span>
                . Set{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-800">
                  VITE_{safeAppId.replace(/-/g, "_").toUpperCase()}_URL
                </code>{" "}
                when its Booking Core API is deployed to stream live records.
              </p>
            </section>
          </div>
        ) : (
          /* LIVE 3-COLUMN APPLICATION WORKSPACE */
          <div className="flex flex-col gap-5 xl:flex-row">
            <div className="grid min-w-0 flex-1 grid-cols-1 gap-5 xl:grid-cols-12">
              {/* LEFT SIDEBAR: CATEGORIES OVERVIEW + SERVICE TELEMETRY */}
              {hasLeftRail && (
                <aside className="space-y-4 xl:col-span-2">
                  {categoryFilter && categories.length > 0 && (
                    <section className="cc-card p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-slate-900">
                          {categoryOptionsResource?.label ?? "Categories"}
                        </h3>
                        {categoryId && (
                          <button
                            type="button"
                            onClick={() => {
                              setCategoryId("");
                              resetPage();
                            }}
                            className="text-xs font-bold text-[#2563EB] hover:underline"
                          >
                            Reset
                          </button>
                        )}
                      </div>

                      <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryId("");
                            resetPage();
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                            categoryId === ""
                              ? "text-white"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                          style={
                            categoryId === ""
                              ? { backgroundColor: brand.color }
                              : undefined
                          }
                        >
                          <span>All {activeResource.label}</span>
                          <span className="font-data text-[11px] opacity-90">
                            {resourceTotal}
                          </span>
                        </button>

                        {categories.map((cat, idx) => {
                          const active =
                            String(categoryId) === String(cat.id);
                          const dotColor =
                            CHART_PALETTE[idx % CHART_PALETTE.length];
                          const count = activeResource.paginated
                            ? (active ? resourceQuery.data?.meta?.total : undefined)
                            : categoryCounts.get(String(cat.id));
                          return (
                            <button
                              key={String(cat.id)}
                              type="button"
                              onClick={() => {
                                setCategoryId(String(cat.id));
                                resetPage();
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                                active
                                  ? "bg-slate-900 text-white"
                                  : "text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: dotColor }}
                                />
                                <span className="truncate">{cat.name}</span>
                              </span>
                              {count !== undefined && (
                                <span
                                  className={`rounded-md px-1.5 py-0.5 font-data text-[10px] font-bold ${
                                    active
                                      ? "bg-white/20 text-white"
                                      : "bg-slate-100 text-slate-500"
                                  }`}
                                >
                                  {count}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Brand Runtime Telemetry Card */}
                  <section
                    className="rounded-2xl border p-4"
                    style={{
                      backgroundColor: brand.softBg,
                      borderColor: `${brand.color}26`,
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <BrandTile appId={safeAppId} size="xs" />
                      <span className="text-xs font-extrabold text-slate-900">
                        {brand.name} API
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                      {brand.headline}
                    </p>
                    <div className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-2.5 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Database size={11} />
                          Database
                        </span>
                        <span className="font-bold text-emerald-700">
                          {bffApp?.health?.database ?? "CONNECTED"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Activity size={11} />
                          Latency
                        </span>
                        <span className="font-data font-bold text-slate-800">
                          {bffApp?.health?.latencyMs
                            ? `${bffApp.health.latencyMs} ms`
                            : "Live"}
                        </span>
                      </div>
                    </div>
                  </section>
                </aside>
              )}

              {/* CENTER MAIN DATA TABLE / SOCIAL & PRODUCT CARD GRID */}
              <TabsPrimitive.Content
                value={activeResource.key}
                className={`space-y-4 outline-none ${centerColClass}`}
              >
                {/* FILTER & VIEW MODE BAR */}
                <div className="cc-card flex flex-wrap items-center justify-between gap-3 p-3.5">
                  <div className="relative min-w-[200px] flex-1 sm:max-w-sm">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        resetPage();
                      }}
                      placeholder={`Search ${activeResource.label.toLowerCase()}...`}
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-[#0F2D6B]/40 focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {categoryFilter && categories.length > 0 && (
                      <select
                        aria-label={categoryOptionsResource?.label ?? "Categories"}
                        value={categoryId}
                        onChange={(e) => {
                          setCategoryId(e.target.value);
                          resetPage();
                        }}
                        className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none"
                      >
                        <option value="">
                          All {categoryOptionsResource?.label ?? "Categories"}
                        </option>
                        {categories.map((cat) => (
                          <option key={String(cat.id)} value={String(cat.id)}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    )}

                    {activeResource.params?.sort && (
                      <select
                        aria-label="Sort order"
                        value={`${sort}:${order}`}
                        onChange={(e) => {
                          const [s, o] = e.target.value.split(":");
                          setSort(s);
                          setOrder(o);
                          resetPage();
                        }}
                        className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none"
                      >
                        <option value="createdAt:desc">Newest First</option>
                        <option value="createdAt:asc">Oldest First</option>
                        <option value="name:asc">Name (A-Z)</option>
                      </select>
                    )}

                    <div className="flex items-center rounded-xl bg-slate-100 p-0.5">
                      <button
                        type="button"
                        onClick={() => setViewMode("table")}
                        aria-label="Table view"
                        className={`rounded-lg p-1.5 transition-colors ${
                          viewMode === "table"
                            ? "text-white shadow-2xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                        style={
                          viewMode === "table"
                            ? { backgroundColor: brand.color }
                            : undefined
                        }
                      >
                        <List size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("grid")}
                        aria-label="Card grid view"
                        className={`rounded-lg p-1.5 transition-colors ${
                          viewMode === "grid"
                            ? "text-white shadow-2xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                        style={
                          viewMode === "grid"
                            ? { backgroundColor: brand.color }
                            : undefined
                        }
                      >
                        <LayoutGrid size={15} />
                      </button>
                    </div>
                  </div>
                </div>

                {viewMode === "table" ? (
                  <ResourceTab<Record<string, unknown>>
                    columns={columns}
                    data={paginatedData as Record<string, unknown>[]}
                    isLoading={resourceQuery.isLoading}
                    isError={resourceQuery.isError}
                    onRowClick={isRowClickable ? handleRowClick : undefined}
                  />
                ) : resourceQuery.isLoading ? (
                  <Loading label={`Loading ${activeResource.label}...`} />
                ) : resourceQuery.isError ? (
                  <ErrorState description="Couldn't load this data. Please try again shortly." />
                ) : (paginatedData as Record<string, unknown>[]).length === 0 ? (
                  <EmptyState />
                ) : (
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {(paginatedData as Record<string, unknown>[]).map(
                      (row, idx) => {
                        const img = pickImageFromRow(row);
                        const catBadge = pickCategoryBadge(row);
                        const engagement = pickEngagementCounts(row);
                        const visibleKeys = Object.keys(row)
                          .filter((k) => !isHiddenField(k))
                          .filter(
                            (k) =>
                              ![
                                "name",
                                "title",
                                "fullName",
                                "description",
                                "caption",
                                "content",
                                "imageUrl",
                                "coverUrl",
                                "avatarUrl",
                                "images",
                                "_count",
                              ].includes(k),
                          )
                          .slice(0, 3);

                        return (
                          <div
                            key={String(row.id ?? idx)}
                            onClick={() =>
                              isRowClickable && handleRowClick(row)
                            }
                            className={`cc-card flex flex-col justify-between overflow-hidden p-4 transition-all hover:-translate-y-0.5 hover:shadow-md ${
                              isRowClickable ? "cursor-pointer" : ""
                            }`}
                          >
                            <div>
                              {img ? (
                                <SafeCardImage
                                  src={img}
                                  alt={pickTitleFromRow(row)}
                                  appId={safeAppId}
                                />
                              ) : (
                                safeAppId === "codigram" && (
                                  <div
                                    className="mb-3 flex h-36 w-full flex-col items-center justify-center rounded-xl p-4 text-center"
                                    style={{ background: brand.bannerGradient }}
                                  >
                                    <p className="font-script text-xl font-bold text-white drop-shadow">
                                      {pickTitleFromRow(row)}
                                    </p>
                                  </div>
                                )
                              )}

                              <div className="flex items-start justify-between gap-2">
                                <div className="text-sm font-extrabold text-slate-900">
                                  {pickTitleFromRow(row)}
                                </div>
                                {catBadge && (
                                  <span
                                    className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                                    style={{
                                      backgroundColor: `${brand.color}18`,
                                      color: brand.color,
                                    }}
                                  >
                                    {catBadge}
                                  </span>
                                )}
                              </div>

                              <div className="mt-1 line-clamp-2 text-xs text-slate-500">
                                {pickSubtitleFromRow(row)}
                              </div>

                              {visibleKeys.length > 0 && (
                                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5">
                                  {visibleKeys.map((k) => (
                                    <div
                                      key={k}
                                      className="flex items-center justify-between gap-2 text-xs"
                                    >
                                      <span className="text-slate-400">
                                        {humanize(k)}
                                      </span>
                                      <span className="truncate font-semibold text-slate-700">
                                        {renderValue(k, row[k])}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {(engagement.likes !== undefined ||
                              engagement.comments !== undefined) && (
                              <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-2.5 text-xs font-semibold text-slate-500">
                                {engagement.likes !== undefined && (
                                  <span className="inline-flex items-center gap-1">
                                    <Heart
                                      size={13}
                                      className="fill-rose-500 text-rose-500"
                                    />
                                    {engagement.likes}
                                  </span>
                                )}
                                {engagement.comments !== undefined && (
                                  <span className="inline-flex items-center gap-1">
                                    <MessageCircle
                                      size={13}
                                      className="text-slate-400"
                                    />
                                    {engagement.comments}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      },
                    )}
                  </div>
                )}

                <ApplicationPagination
                  page={page}
                  totalPages={totalPages}
                  onPageChange={(newPage) =>
                    setPageByResource((prev) => ({
                      ...prev,
                      [activeTab]: newPage,
                    }))
                  }
                />
              </TabsPrimitive.Content>

              {/* RIGHT ANALYTICS & RECENT ITEMS RAIL */}
              {hasRightRail && (
                <aside className="space-y-4 xl:col-span-3">
                  {/* Recent Items Preview */}
                  {recentRows.length > 0 && (
                    <section className="cc-card p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-slate-900">
                          Recent {activeResource.label}
                        </h3>
                        <span className="text-[11px] font-semibold text-slate-400">
                          Latest {recentRows.length}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {recentRows.map((row, idx) => {
                          const badge = pickCategoryBadge(row);
                          return (
                            <div
                              key={String(row.id ?? idx)}
                              onClick={() =>
                                isRowClickable && handleRowClick(row)
                              }
                              className={`flex items-center justify-between gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 ${
                                isRowClickable
                                  ? "cursor-pointer hover:bg-slate-100/80"
                                  : ""
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <BrandTile appId={safeAppId} size="xs" />
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-bold text-slate-900">
                                    {pickTitleFromRow(row)}
                                  </div>
                                  <div className="truncate text-[11px] text-slate-500">
                                    {pickSubtitleFromRow(row)}
                                  </div>
                                </div>
                              </div>

                              {badge && (
                                <span
                                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                                  style={{
                                    backgroundColor: `${brand.color}16`,
                                    color: brand.color,
                                  }}
                                >
                                  {badge}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Dataset Distribution Donut */}
                  {distributionData.length > 1 && (
                    <section className="cc-card p-4">
                      <h3 className="mb-3 text-sm font-extrabold text-slate-900">
                        {brand.name} Distribution
                      </h3>
                      <div className="flex items-center gap-3">
                        <div className="relative h-28 w-28 shrink-0">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={distributionData}
                                dataKey="value"
                                innerRadius={34}
                                outerRadius={50}
                                paddingAngle={2}
                                stroke="none"
                                isAnimationActive={false}
                              >
                                {distributionData.map((entry) => (
                                  <Cell key={entry.name} fill={entry.color} />
                                ))}
                              </Pie>
                              <Tooltip />
                            </PieChart>
                          </ResponsiveContainer>
                          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                            <span className="font-data text-base font-extrabold text-slate-900">
                              {totalResourceRecords}
                            </span>
                            <span className="text-[9px] text-slate-400">
                              Records
                            </span>
                          </div>
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          {distributionData.map((d) => {
                            const pct =
                              totalResourceRecords > 0
                                ? Math.round(
                                    (d.value / totalResourceRecords) * 100,
                                  )
                                : 0;
                            return (
                              <div
                                key={d.name}
                                className="flex items-center justify-between gap-2 text-[11px]"
                              >
                                <span className="flex min-w-0 items-center gap-1.5 text-slate-600">
                                  <span
                                    className="h-2 w-2 shrink-0 rounded-full"
                                    style={{ backgroundColor: d.color }}
                                  />
                                  <span className="truncate">{d.name}</span>
                                </span>
                                <span className="font-data font-bold text-slate-700">
                                  {d.value}{" "}
                                  <span className="text-[10px] font-normal text-slate-400">
                                    ({pct}%)
                                  </span>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </section>
                  )}
                </aside>
              )}
            </div>

            {/* CONTEXTUAL DETAIL SLIDE-OVER PANEL */}
            {detailConfig && (
              <DetailPanel isOpen={selectedParentId !== null}>
                <DetailPanelHeader
                  title={detailConfig.label}
                  subtitle={`${detailConfig.parentResourceKey.slice(0, -1) || "Item"} #${selectedParentId ?? ""}`}
                  onClose={() => setSelectedParentId(null)}
                />

                <div className="space-y-3 p-4">
                  {detailQuery.isLoading && (
                    <Loading
                      label={`Loading ${detailConfig.label.toLowerCase()}...`}
                    />
                  )}

                  {detailQuery.isError && (
                    <ErrorState
                      description={`Couldn't load ${detailConfig.label.toLowerCase()} for this item.`}
                    />
                  )}

                  {!detailQuery.isLoading &&
                    !detailQuery.isError &&
                    (detailQuery.data?.data.length ?? 0) === 0 && (
                      <EmptyState
                        description={`No ${detailConfig.label.toLowerCase()} yet for this item.`}
                      />
                    )}

                  {(detailQuery.data?.data ?? []).map((item, index) => (
                    <div
                      key={(item as { id?: string | number }).id ?? index}
                      className="space-y-1.5 rounded-xl border border-slate-200 p-3"
                    >
                      {Object.keys(item)
                        .filter((key) => !isHiddenField(key))
                        .filter(
                          (key) =>
                            !Array.isArray(
                              (item as Record<string, unknown>)[key],
                            ),
                        )
                        .map((key) => (
                          <div
                            key={key}
                            className="flex items-start justify-between gap-3 text-xs"
                          >
                            <span className="shrink-0 font-semibold text-slate-500">
                              {humanize(key)}
                            </span>
                            <span className="text-right text-slate-800">
                              {renderValue(
                                key,
                                (item as Record<string, unknown>)[key],
                              )}
                            </span>
                          </div>
                        ))}
                    </div>
                  ))}
                </div>
              </DetailPanel>
            )}
          </div>
        )}
      </TabsPrimitive.Root>
    </div>
  );
}

export default function ApplicationPage() {
  const { appId } = useParams<{ appId: string }>();

  return <ApplicationPageContent key={appId} appId={appId} />;
}
