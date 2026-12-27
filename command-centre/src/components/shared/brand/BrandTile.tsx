import { getBrandTheme } from "@/lib/brand-theme.config";
import { cn } from "@/lib/utils";

export type BrandTileSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<BrandTileSize, { box: string; icon: number }> = {
  xs: { box: "h-6 w-6 rounded-md", icon: 13 },
  sm: { box: "h-8 w-8 rounded-lg", icon: 16 },
  md: { box: "h-10 w-10 rounded-xl", icon: 20 },
  lg: { box: "h-12 w-12 rounded-2xl", icon: 23 },
  xl: { box: "h-16 w-16 rounded-2xl", icon: 30 },
};

interface BrandTileProps {
  appId: string;
  size?: BrandTileSize;
  status?: "online" | "offline" | "warning" | "not-deployed";
  className?: string;
}

export function BrandTile({
  appId,
  size = "md",
  status,
  className,
}: BrandTileProps) {
  const brand = getBrandTheme(appId);
  const Icon = brand.icon;
  const dims = SIZE_CLASSES[size];

  const dotColor =
    status === "online"
      ? "bg-emerald-500"
      : status === "warning"
        ? "bg-amber-500"
        : status === "offline"
          ? "bg-rose-500"
          : "bg-slate-400";

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center text-white shadow-sm transition-transform",
        dims.box,
        className,
      )}
      style={{
        backgroundColor: brand.color,
        boxShadow: `0 6px 14px -4px ${brand.color}66`,
      }}
    >
      <Icon size={dims.icon} strokeWidth={2} />

      {status && (
        <span
          className={cn(
            "absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white",
            dotColor,
          )}
        />
      )}
    </div>
  );
}

export default BrandTile;
