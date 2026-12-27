import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  Compass,
  Home,
  LayoutGrid,
  RefreshCw,
  Search,
  ShoppingCart,
  Star,
  X,
} from "lucide-react";

import { PATHS } from "@/app/routes/paths";
import BrandTile from "@/components/shared/brand/BrandTile";
import { prefetchApplication } from "@/features/applications/utils/prefetch-application";
import {
  CORE_GROUP_THEMES,
  filterBrandIds,
  getBrandTheme,
  ORDERED_BRAND_IDS,
} from "@/lib/brand-theme.config";

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  section: "Navigation" | "Applications" | "Quick Actions";
  appId?: string;
  icon?: typeof Home;
  badge?: string;
  badgeColor?: string;
  onSelect: () => void;
}

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  onRefreshSnapshots?: () => void;
}

export default function CommandSearchModal({
  open,
  onClose,
  onRefreshSnapshots,
}: CommandSearchModalProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<CommandItem[]>(() => {
    const go = (path: string) => {
      navigate(path);
      onClose();
    };

    const navItems: CommandItem[] = [
      {
        id: "nav-home",
        title: "Command Centre",
        subtitle: "Overview, ecosystem KPIs, recent orders & reviews",
        section: "Navigation",
        icon: Home,
        onSelect: () => go(PATHS.COMMANDCENTRE),
      },
      {
        id: "nav-apps",
        title: "All Applications",
        subtitle: "Browse all 12 ecosystem applications across 3 cores",
        section: "Navigation",
        icon: LayoutGrid,
        onSelect: () => go(PATHS.APPLICATIONS),
      },
      {
        id: "nav-orders",
        title: "Orders",
        subtitle: "Kanban board, customer transactions & order revenue",
        section: "Navigation",
        icon: ShoppingCart,
        onSelect: () => go(PATHS.ORDERS),
      },
      {
        id: "nav-reviews",
        title: "Reviews",
        subtitle: "Customer feedback, star ratings & sentiment analytics",
        section: "Navigation",
        icon: Star,
        onSelect: () => go(PATHS.REVIEWS),
      },
      {
        id: "nav-monitoring",
        title: "Monitoring",
        subtitle: "Real-time health, latency sparklines & core status",
        section: "Navigation",
        icon: Activity,
        onSelect: () => go(PATHS.MONITORING),
      },
      {
        id: "nav-map",
        title: "Ecosystem Map",
        subtitle: "Interactive 3D/isometric city architecture map",
        section: "Navigation",
        icon: Compass,
        onSelect: () => go(PATHS.ECOSYSTEM_MAP),
      },
    ];

    const appItems: CommandItem[] = ORDERED_BRAND_IDS.map((appId) => {
      const brand = getBrandTheme(appId);
      const core = CORE_GROUP_THEMES[brand.coreGroup];
      return {
        id: `app-${appId}`,
        title: brand.name,
        subtitle: `${brand.platformTitle} · ${brand.category}`,
        section: "Applications",
        appId,
        badge: core.shortLabel,
        badgeColor: core.color,
        onSelect: () => {
          prefetchApplication(queryClient, appId);
          go(`${PATHS.APPLICATIONS}/${appId}`);
        },
      };
    });

    const actionItems: CommandItem[] = onRefreshSnapshots
      ? [
          {
            id: "act-refresh",
            title: "Refresh BFF Snapshots Now",
            subtitle: "Trigger background revalidation for all deployed services",
            section: "Quick Actions",
            icon: RefreshCw,
            onSelect: () => {
              onRefreshSnapshots();
              onClose();
            },
          },
        ]
      : [];

    return [...navItems, ...appItems, ...actionItems];
  }, [navigate, onClose, onRefreshSnapshots, queryClient]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    const brands: readonly string[] = filterBrandIds("ALL", q);
    return items.filter(
      (item) =>
        (item.appId && brands.includes(item.appId)) ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        (item.badge?.toLowerCase().includes(q) ?? false),
    );
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0 ? 0 : (prev + 1) % filtered.length,
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0
            ? 0
            : (prev - 1 + filtered.length) % filtered.length,
        );
      } else if (e.key === "Enter" && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].onSelect();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, selectedIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-4 pt-20 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
          <Search size={18} className="shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search applications, pages, cores, or actions..."
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedIndex(0);
              }}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X size={15} />
            </button>
          )}
          <kbd className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[420px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No matches found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            (["Navigation", "Applications", "Quick Actions"] as const).map(
              (section) => {
                const group = filtered.filter((item) => item.section === section);
                if (group.length === 0) return null;

                return (
                  <div key={section} className="mb-2 last:mb-0">
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {section}
                    </div>
                    <div className="space-y-0.5">
                      {group.map((item) => {
                        const globalIdx = filtered.indexOf(item);
                        const active = globalIdx === selectedIndex;
                        const Icon = item.icon;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => {
                              setSelectedIndex(globalIdx);
                              if (item.appId) {
                                prefetchApplication(queryClient, item.appId);
                              }
                            }}
                            onClick={item.onSelect}
                            className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                              active
                                ? "bg-[#0F2D6B]/8 text-[#0F2D6B]"
                                : "text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {item.appId ? (
                                <BrandTile appId={item.appId} size="sm" />
                              ) : (
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#0F2D6B]">
                                  {Icon && <Icon size={16} />}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-slate-900">
                                  {item.title}
                                </div>
                                <div className="truncate text-xs text-slate-500">
                                  {item.subtitle}
                                </div>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              {item.badge && (
                                <span
                                  className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                                  style={{
                                    backgroundColor: `${item.badgeColor}18`,
                                    color: item.badgeColor,
                                  }}
                                >
                                  {item.badge}
                                </span>
                              )}
                              <ArrowRight
                                size={14}
                                className={
                                  active ? "text-[#0F2D6B]" : "text-slate-300"
                                }
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              },
            )
          )}
        </div>
      </div>
    </div>
  );
}
