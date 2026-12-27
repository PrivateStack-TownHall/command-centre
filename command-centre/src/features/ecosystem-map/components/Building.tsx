import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

import BrandTile from "@/components/shared/brand/BrandTile";
import type { BffApplication } from "@/features/bff/types/bff.type";
import { CORE_GROUP_THEMES, getBrandTheme } from "@/lib/brand-theme.config";
import type { Application } from "@/lib/constants";

import { BUILDING_ART } from "../config/building-art.config";
import BuildingArt from "./BuildingArt";

interface BuildingProps {
  app: Application;
  bffApp?: BffApplication;
  isSelected: boolean;
  index: number;
  onClick: () => void;
}

export default function Building({
  app,
  bffApp,
  isSelected,
  index,
  onClick,
}: BuildingProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const art = BUILDING_ART[app.id];
  const brand = getBrandTheme(app.id);
  const core = CORE_GROUP_THEMES[brand.coreGroup];
  const isDeployed = Boolean(app.url?.trim());
  const isOnline = isDeployed && bffApp?.health?.status === "UP";
  const latency = bffApp?.health?.latencyMs;

  const status = !isDeployed ? "Blueprint" : isOnline ? "Online" : "Offline";
  const summary = [core.shortLabel, status, isOnline && latency ? latency + " ms" : null]
    .filter(Boolean)
    .join(" / ");

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      title={summary}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: index * 0.03 }}
      whileHover={{ y: -3 }}
      className={`cc-card group @container relative isolate aspect-[348/238] w-full min-w-0 overflow-hidden text-left transition-shadow hover:shadow-lg ${
        isSelected ? "ring-2 ring-offset-2" : ""
      }`}
      style={{
        backgroundColor: brand.softBg,
        "--tw-ring-color": brand.color,
      } as React.CSSProperties}
    >
      <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-[3.5cqw] p-[4.5cqw]">
        <BrandTile
          appId={app.id}
          size="lg"
          className="h-[15cqw] w-[15cqw] rounded-xl"
          status={!isDeployed ? "not-deployed" : isOnline ? "online" : "offline"}
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-[clamp(14px,4.6cqw,18px)] font-extrabold text-slate-900">
            {brand.name}
          </h3>
          <p className="text-[clamp(11px,3.7cqw,14px)] font-medium leading-tight text-slate-600">
            {brand.platformTitle}
          </p>
          <span className="sr-only">{summary}</span>
        </div>
        <span className="flex size-[11cqw] shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-700 shadow-sm group-hover:text-[#0F2D6B]">
          <ArrowRight className="size-1/2" />
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[71%] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_11%)]">
        {imageFailed ? (
          <BuildingArt
            variant={art?.variant ?? "shop"}
            color={brand.color}
            name={brand.shortName}
          />
        ) : (
          <img
            src={`/buildings/${app.id}.webp`}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
          />
        )}
      </div>
    </motion.button>
  );
}
