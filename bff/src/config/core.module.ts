import { Global, Module } from "@nestjs/common";

import { UpstreamHttpClient } from "../common/http/upstream-http.client";

import { resolveApplications } from "./applications.config";
import { APPLICATIONS_TOKEN, CLOCK_TOKEN } from "./tokens";

/**
 * Shared singleton infrastructure across all feature modules:
 *  - one UpstreamHttpClient (shared HTTP/HTTPS keep-alive connection pool);
 *  - one resolved applications registry;
 *  - one injectable clock.
 */
@Global()
@Module({
  providers: [
    UpstreamHttpClient,
    {
      // ConfigModule has already loaded .env into process.env by now.
      provide: APPLICATIONS_TOKEN,
      useFactory: () => resolveApplications(process.env),
    },
    { provide: CLOCK_TOKEN, useValue: () => new Date() },
  ],
  exports: [UpstreamHttpClient, APPLICATIONS_TOKEN, CLOCK_TOKEN],
})
export class CoreModule {}
