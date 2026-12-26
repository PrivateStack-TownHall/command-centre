import { Module } from "@nestjs/common";

import { SourcesModule } from "../sources/sources.module";

import { PrismaSnapshotsRepository } from "./prisma-snapshots.repository";
import { SnapshotsController } from "./snapshots.controller";
import { SnapshotsRepository } from "./snapshots.repository";
import { SnapshotsService } from "./snapshots.service";

@Module({
  imports: [SourcesModule],
  controllers: [SnapshotsController],
  providers: [
    SnapshotsService,
    { provide: SnapshotsRepository, useClass: PrismaSnapshotsRepository },
  ],
  exports: [SnapshotsService, SnapshotsRepository],
})
export class SnapshotsModule {}
