import { Module } from '@nestjs/common';

import { ConfigService } from '../config/config.service.js';
import { StorageClient } from './s3.client.js';

/**
 * Not global, unlike the config and database modules: exactly two things reach the bucket today
 * — `/health`, which asks whether it is there, and the catalogue, which asks for a photograph's
 * URL. A module that imports this is a module that stores or serves a file, and the import is
 * what says so.
 */
@Module({
  providers: [
    {
      // A factory, because `StorageClient` takes the settings rather than the config service and
      // carries no decorator — the seed has to be able to load it (`s3.client.ts`).
      provide: StorageClient,
      useFactory: (config: ConfigService): StorageClient => new StorageClient(config.storage),
      inject: [ConfigService],
    },
  ],
  exports: [StorageClient],
})
export class StorageModule {}
