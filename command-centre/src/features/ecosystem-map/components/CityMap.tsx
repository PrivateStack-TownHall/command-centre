import type { BffApplication } from "@/features/bff/types/bff.type";
import { APPLICATIONS, type Application } from "@/lib/constants";

import Building from "./Building";

interface CityMapProps {
  applications?: Application[];
  bffById?: Map<string, BffApplication>;
  selectedAppId?: string | null;
  onSelectApp: (appId: string) => void;
}

const EMPTY_BFF_MAP = new Map<string, BffApplication>();

export default function CityMap({
  applications = APPLICATIONS,
  bffById = EMPTY_BFF_MAP,
  selectedAppId = null,
  onSelectApp,
}: CityMapProps) {
  return (
    <div className="grid grid-cols-1 gap-[18px] @min-[560px]:grid-cols-2 @min-[880px]:grid-cols-3 @min-[1200px]:grid-cols-4">
      {applications.map((app, index) => (
        <Building
          key={app.id}
          app={app}
          bffApp={bffById.get(app.id)}
          isSelected={selectedAppId === app.id}
          index={index}
          onClick={() => onSelectApp(app.id)}
        />
      ))}
    </div>
  );
}
