import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { CoreModule } from "./config/core.module";
import { validateEnv } from "./config/env.validation";
import { DashboardModule } from "./dashboard/dashboard.module";
import { PrismaModule } from "./prisma/prisma.module";
import { HealthModule } from "./health/health.module";
import { MonitoringModule } from "./monitoring/monitoring.module";
import { SnapshotsModule } from "./snapshots/snapshots.module";
import { UpstreamCacheModule } from "./upstream-cache/upstream-cache.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    CoreModule,
    PrismaModule,
    UpstreamCacheModule,
    SnapshotsModule,
    DashboardModule,
    MonitoringModule,
    HealthModule,
  ],
})
export class AppModule {}
