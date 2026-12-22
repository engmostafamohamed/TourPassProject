import { HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

import type { StorageSettings } from './storage.settings.js';

/** The bytes to store and what they are. The key is also what `media_assets.storage_key` holds. */
export interface PutObject {
  key: string;
  body: Uint8Array;
  contentType: string;
}

/**
 * Puts files in the bucket and says where a public one is served from.
 *
 * The bucket is Cloudflare R2 in production and MinIO locally (`D1`, `TP-84`); both speak S3, so
 * there is one client for the two of them and the endpoint is the only difference. A client that
 * behaved differently per provider would be a client with two code paths and one of them
 * untested.
 *
 * **It is inert when nothing is configured**, the same way error reporting is without a DSN
 * (`D41`). A clone with no MinIO running still starts, `/health` reports storage as `skipped`
 * rather than `ok`, and the catalogue answers no photograph — which the pages already render,
 * because every city card was a tinted placeholder before this existed.
 *
 * It takes the settings and not `ConfigService`, and carries no `@Injectable()`: the seed is a
 * plain ES module and can load neither a decorator nor the config service. `StorageModule` builds
 * it with a factory, exactly as `ConfigModule` builds `ConfigService` and for the same reason.
 * The constructor assigns its field by hand for the same reason — Node's type stripping refuses
 * a parameter property, and `pnpm db:seed` says so the moment one is written.
 *
 * The class is `StorageClient` and not `S3Client`: that name belongs to the SDK, and nothing
 * above this file should have to know which protocol the bucket speaks.
 */
export class StorageClient {
  private readonly settings: StorageSettings | undefined;
  private readonly s3: S3Client | undefined;

  constructor(settings: StorageSettings | undefined) {
    this.settings = settings;
    this.s3 = settings
      ? new S3Client({
          endpoint: settings.endpoint,
          // R2 ignores the region and the SDK refuses to start without one.
          region: 'auto',
          // MinIO serves a bucket as a path (`/tourpass/key`), because `tourpass.minio` resolves
          // to nothing. R2 accepts the same form, so this is one setting and not a variable.
          forcePathStyle: true,
          credentials: {
            accessKeyId: settings.accessKeyId,
            secretAccessKey: settings.secretAccessKey,
          },
        })
      : undefined;
  }

  /** False when no bucket is configured. A caller checks this rather than catching a throw. */
  get configured(): boolean {
    return this.s3 !== undefined;
  }

  /** Stores an object, replacing whatever was at that key. */
  async put({ key, body, contentType }: PutObject): Promise<void> {
    const { s3, bucket } = this.ready();

    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));
  }

  /** Throws when the bucket cannot be reached or does not exist. What `/health` reports on. */
  async checkBucket(): Promise<void> {
    const { s3, bucket } = this.ready();

    await s3.send(new HeadBucketCommand({ Bucket: bucket }));
  }

  /**
   * Where a public object is served from.
   *
   * Built from configuration and never from the client, because this is the CDN's hostname in
   * production and the bucket's only by coincidence in development — and in Docker it is not even
   * the same host locally: the API writes through `minio:9000` and a browser reaches the same
   * bucket at `localhost:9000`.
   */
  publicUrl(key: string): string {
    return `${this.ready().publicUrl}/${key}`;
  }

  private ready(): StorageSettings & { s3: S3Client } {
    if (!this.s3 || !this.settings) {
      throw new Error('Storage was used while no bucket is configured. Check `configured` first.');
    }

    return { ...this.settings, s3: this.s3 };
  }
}
