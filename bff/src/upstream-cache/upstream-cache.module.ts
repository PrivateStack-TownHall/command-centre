import { Module } from "@nestjs/common";

import { UpstreamCacheController } from "./upstream-cache.controller";
import { UpstreamCacheService } from "./upstream-cache.service";

@Module({
  controllers: [UpstreamCacheController],
  providers: [UpstreamCacheService],
  exports: [UpstreamCacheService],
})
export class UpstreamCacheModule {}
