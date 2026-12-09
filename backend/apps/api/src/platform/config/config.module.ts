import { Global, Module } from '@nestjs/common';

import { ConfigService } from './config.service.js';

/**
 * Global, because nearly every module needs a value from it and threading an import through
 * twenty modules teaches nobody anything.
 *
 * It is the only global module here. Anything else is imported where it is used, so the
 * dependency shows in the file that has it.
 */
@Global()
@Module({
  providers: [
    {
      // Built here rather than by Nest. The constructor takes an optional Env so a test can
      // pass one, and `emitDecoratorMetadata` would otherwise have Nest try to resolve that
      // parameter as a provider and fail. A factory sidesteps the question.
      provide: ConfigService,
      useFactory: (): ConfigService => new ConfigService(),
    },
  ],
  exports: [ConfigService],
})
export class ConfigModule {}
