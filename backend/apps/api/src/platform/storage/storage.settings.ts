/**
 * The bucket, read off the environment.
 *
 * **No imports on purpose.** The seed is an ES module Node runs from source, so it cannot load
 * anything with a decorator in it or a `.js` import that resolves to a `.ts` file — which is why
 * it reads `process.env.DATABASE_URL` by hand. This file it *can* load, so the API and the seed
 * agree about what "configured" means rather than each deciding for itself.
 *
 * The schema (`env.schema.ts`) is what refuses a half-set bucket at startup. This only reports
 * what is there.
 */
export interface StorageSettings {
  /** Where the API writes. `http://minio:9000` locally, R2's endpoint in production. */
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** Where a browser reads. Often a different host entirely — see `STORAGE_PUBLIC_URL`. */
  publicUrl: string;
}

/** `undefined` when no bucket is configured, which is a state this build supports (`TP-452`). */
export function storageSettings(env: Record<string, string | undefined>): StorageSettings | undefined {
  const endpoint = trimmed(env['STORAGE_ENDPOINT']);
  const bucket = trimmed(env['STORAGE_BUCKET']);
  const accessKeyId = trimmed(env['STORAGE_ACCESS_KEY_ID']);
  const secretAccessKey = trimmed(env['STORAGE_SECRET_ACCESS_KEY']);

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return undefined;

  return {
    endpoint,
    bucket,
    accessKeyId,
    secretAccessKey,
    // The bucket's own address is right for a bare local MinIO and wrong everywhere else.
    publicUrl: trimmed(env['STORAGE_PUBLIC_URL']) ?? `${endpoint}/${bucket}`,
  };
}

/** A blank variable means it was not set, and a trailing slash would double in every URL. */
function trimmed(value: string | undefined): string | undefined {
  const text = value?.trim().replace(/\/$/, '');
  return text === '' ? undefined : text;
}
