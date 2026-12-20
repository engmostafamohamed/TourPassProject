import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';

import { ConfigModule, ConfigService } from '../config/index.js';

/**
 * The **per-IP** half of `D19`, for development and CI.
 *
 * Read this next to `modules/customers/application/sign-in-attempts.service.ts`: the two halves
 * answer different attacks and live in different places on purpose.
 *
 *   per address  one account, many passwords  → a PostgreSQL table, right across instances
 *   per IP       many accounts, few passwords → here, and **Cloudflare in production**
 *
 * The address is in the request body, which Cloudflare cannot see; the IP it can, and at the
 * edge a flood never reaches the server at all. So this module is deliberately the lesser of
 * the two: it counts in the process's own memory, which is correct with one instance and
 * silently wrong with two — accepted only because nothing is in front of the API locally or in
 * CI, which is exactly where it is the real layer.
 *
 * **It is not registered globally.** A throttler over every endpoint would count a visitor
 * browsing programmes against somebody signing in, and would have to be given an exception per
 * route. The guard is put on the routes that need it, one at a time, with the numbers each
 * feature's own issue decides (`D19`).
 */
@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const { limit, ttlMillis } = config.ipRateLimit;

        return {
          throttlers: [{ name: 'ip', limit, ttl: ttlMillis }],
          // The address Express reports, which `TRUST_PROXY_HOPS` already makes the visitor's
          // own rather than the proxy's (`TP-85`). Without that, every request behind Caddy
          // carries the same address and this limit treats the whole internet as one caller.
          getTracker: (req: { ip?: string }) => Promise.resolve(req.ip ?? 'unknown'),
        };
      },
    }),
  ],
  exports: [ThrottlerModule],
})
export class RateLimitModule {}
