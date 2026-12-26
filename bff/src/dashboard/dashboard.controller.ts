import { BadRequestException, Controller, Get, ParseIntPipe, Query } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";

import { DashboardService } from "./dashboard.service";

const MAX_LATEST_LIMIT = 50;

@ApiTags("Dashboard")
@Controller("dashboard")
export class DashboardController {
  constructor(readonly dashboard: DashboardService) {}

  @Get()
  @ApiOperation({
    summary: "Dashboard data for every application",
    description:
      "Answers immediately from stored snapshots. Each application carries `freshness`, `fetchedAt` and `refreshing`; stale or missing snapshots are refreshed in the background.",
  })
  @ApiQuery({
    name: "limit",
    required: false,
    example: 5,
    description: `Maximum items returned in latestReviews, latestOrders, and latestActivities (1-${MAX_LATEST_LIMIT}).`,
  })
  getDashboard(
    @Query("limit", new ParseIntPipe({ optional: true })) limit = 5,
  ) {
    if (limit < 1 || limit > MAX_LATEST_LIMIT) {
      throw new BadRequestException(`"limit" must be between 1 and ${MAX_LATEST_LIMIT}`);
    }

    return this.dashboard.getDashboard(limit);
  }
}
