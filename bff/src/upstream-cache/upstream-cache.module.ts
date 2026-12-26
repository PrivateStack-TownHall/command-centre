import { Module } from "@nestjs/common";

import { UpstreamHttpClient } from "../common/http/upstream-http.client";
import { resolveApplications } from "../config/applications.config";
import { APPLICATIONS_TOKEN, CLOCK_TOKEN } from "../config/tokens";

import { UpstreamCacheController } from "./upstream-cache.controller";
import { UpstreamCacheService } from "./upstream-cache.service";

@Module({
  controllers: [UpstreamCacheController],
  providers: [
    UpstreamHttpClient,
    UpstreamCacheService,
    {
      provide: APPLICATIONS_TOKEN,
      useFactory: () => resolveApplications(process.env),
    },
    { provide: CLOCK_TOKEN, useValue: () => new Date() },
  ],
  exports: [UpstreamCacheService],
})
export class UpstreamCacheModule {}
