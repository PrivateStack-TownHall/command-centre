import { Module } from "@nestjs/common";

import { UpstreamCacheModule } from "../upstream-cache/upstream-cache.module";

import { ApplicationSourceService } from "./application-source.service";

@Module({
  imports: [UpstreamCacheModule],
  providers: [ApplicationSourceService],
  exports: [ApplicationSourceService],
})
export class SourcesModule {}
