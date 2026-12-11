import { Global, Module } from '@nestjs/common';

import { ConfigService } from '../config/config.service.js';
import { PinoLogger } from './pino.logger.js';

/**
 * Provides the one logger, so anything can inject it.
 *
 * `main.ts` also hands the same instance to Nest with `app.useLogger`, which is what makes the
 * framework's own lines go through it. Built from the config rather than read from
 * `process.env` here: nothing in the codebase reads the environment except the config service.
 */
@Global()
@Module({
  providers: [
    {
      provide: PinoLogger,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new PinoLogger({ level: config.logLevel, pretty: !config.isProduction }),
    },
  ],
  exports: [PinoLogger],
})
export class LoggerModule {}
