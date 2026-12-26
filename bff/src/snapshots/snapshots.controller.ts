import { Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import { ApiOperation, ApiParam, ApiQuery, ApiTags } from "@nestjs/swagger";

import { SnapshotsService } from "./snapshots.service";

@ApiTags("Snapshots")
@Controller("snapshots")
export class SnapshotsController {
  constructor(readonly snapshots: SnapshotsService) {}

  @Get()
  @ApiOperation({
    summary: "List all application snapshots and freshness summary",
    description:
      "Returns the stored snapshot state, freshness, errors, and refresh status for every configured application.",
  })
  getSnapshots() {
    return this.snapshots.getSnapshotsOverview();
  }

  @Get(":appId")
  @ApiOperation({
    summary: "Get one application's stored snapshot",
    description:
      "Reads a single application snapshot by ID and triggers a background refresh if it is stale or missing.",
  })
  @ApiParam({ name: "appId", example: "kings-brew" })
  getSnapshot(@Param("appId") appId: string) {
    return this.snapshots.getSnapshot(appId);
  }

  @Post("refresh")
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: "Refresh snapshots now",
    description:
      "Starts a background refresh. Rate-limited per application by MANUAL_REFRESH_MIN_SECONDS unless `force=true`; results arrive on the next GET /snapshots, /dashboard, or /monitoring.",
  })
  @ApiQuery({ name: "appId", required: false, example: "kings-brew" })
  @ApiQuery({
    name: "force",
    required: false,
    type: Boolean,
    description: "Bypass MANUAL_REFRESH_MIN_SECONDS cooldown (still respects active refresh locks).",
  })
  requestRefresh(@Query("appId") appId?: string, @Query("force") force?: string) {
    const forceRefresh = force === "true" || force === "1";

    return this.snapshots.requestRefresh(appId, forceRefresh);
  }
}
