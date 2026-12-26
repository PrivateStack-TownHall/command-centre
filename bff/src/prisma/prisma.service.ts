import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

/** The Prisma client, connected when the app starts and disconnected on shutdown. */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  readonly logger = new Logger(PrismaService.name);

  constructor() {
    super(
      process.env.DATABASE_URL
        ? { datasources: { db: { url: process.env.DATABASE_URL } } }
        : undefined,
    );
  }

  async onModuleInit() {
    await this.$connect();

    this.logger.log("Connected to the database");
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
