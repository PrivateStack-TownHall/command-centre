import { Controller, Get, Param, Req } from "@nestjs/common";
import { ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";

import { rawResponse } from "../common/interceptors/response.interceptor";

import { UpstreamCacheService } from "./upstream-cache.service";

@ApiTags("Upstream Cache")
@Controller("upstream")
export class UpstreamCacheController {
  constructor(readonly upstreamCache: UpstreamCacheService) {}

  @Get(":appId/*path")
  @ApiOperation({
    summary: "Cached read-only proxy to an ecosystem application endpoint",
    description:
      "Serves cached upstream GET responses immediately (Stale-While-Revalidate) so the frontend avoids Render cold-start delays.",
  })
  @ApiParam({ name: "appId", example: "kings-brew" })
  @ApiParam({ name: "path", example: "public/orders" })
  async getUpstream(
    @Param("appId") appId: string,
    @Req() req: Request,
  ) {
    const prefix = `/upstream/${encodeURIComponent(appId)}`;
    const rawSubPath = req.path.startsWith(prefix)
      ? req.path.slice(prefix.length) || "/"
      : req.path.replace(/^\/upstream\/[^/]+/, "") || "/";

    const body = await this.upstreamCache.get(
      appId,
      rawSubPath,
      req.query as Record<string, unknown>,
    );

    return rawResponse(body);
  }
}
