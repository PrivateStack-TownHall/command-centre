import { Module } from "@nestjs/common";

import { UpstreamHttpClient } from "../common/http/upstream-http.client";
import { UpstreamCacheModule } from "../upstream-cache/upstream-cache.module";

import { ApplicationSourceService } from "./application-source.service";

@Module({
  imports: [UpstreamCacheModule],
  providers: [UpstreamHttpClient, ApplicationSourceService],
  exports: [ApplicationSourceService],
})
export class SourcesModule {}
