import { describe, expect, it } from 'vitest';

import { ConfigService } from '../config/config.service.js';
import { readEnv } from '../config/env.schema.js';
import { StorageClient } from './s3.client.js';

/**
 * A client built from one environment, the way the API builds it at startup.
 *
 * **Nothing in this file is configuration.** Every value below is an input to a test, chosen so
 * that reading it back out proves where it came from: no URL is written into the client, into a
 * page or into a stored row, and changing `STORAGE_PUBLIC_URL` changes every address the product
 * serves with no code touched. The test named "follows the environment" is the one that says so.
 */
function clientFor(env: Record<string, string>): StorageClient {
  return new StorageClient(new ConfigService(readEnv({ ...REQUIRED, ...env })).storage);
}

/** What any environment needs before the bucket is even looked at. */
const REQUIRED = {
  DATABASE_URL: 'postgresql://a-user:a-password@db.test:5432/tourpass',
  SESSION_SECRET: 'a'.repeat(32),
};

/** One configured bucket, as four variables and nothing else. */
const CONFIGURED = {
  STORAGE_ENDPOINT: 'http://minio.test:9000',
  STORAGE_BUCKET: 'tourpass',
  STORAGE_ACCESS_KEY_ID: 'an-access-key-id',
  STORAGE_SECRET_ACCESS_KEY: 'a-secret-access-key',
};

describe('StorageClient', () => {
  it('is not configured when the environment names no bucket', () => {
    expect(clientFor({}).configured).toBe(false);
  });

  it('is configured once all four values are there', () => {
    expect(clientFor(CONFIGURED).configured).toBe(true);
  });

  it('refuses to be used unconfigured, rather than failing at the request', () => {
    const client = clientFor({});

    expect(() => client.publicUrl('catalog/photos/pyramids.jpg')).toThrow(/no bucket is configured/);
  });

  describe('publicUrl', () => {
    it('follows the environment: the same key, two variables, two addresses', () => {
      const key = 'catalog/photos/great-sphinx-of-giza-2.jpg';

      // Local MinIO, the bucket served as a path.
      expect(
        clientFor({ ...CONFIGURED, STORAGE_PUBLIC_URL: 'http://cdn.test/tourpass' }).publicUrl(key),
      ).toBe(`http://cdn.test/tourpass/${key}`);

      // Production: a CDN hostname that shares nothing with the endpoint. One variable moved,
      // no code changed, and every photograph in the catalogue is served from somewhere else.
      expect(
        clientFor({ ...CONFIGURED, STORAGE_PUBLIC_URL: 'https://cdn.tourpass.com' }).publicUrl(key),
      ).toBe(`https://cdn.tourpass.com/${key}`);
    });

    it('falls back to the endpoint and the bucket when the public address is not set', () => {
      expect(clientFor(CONFIGURED).publicUrl('catalog/photos/pyramids.jpg')).toBe(
        'http://minio.test:9000/tourpass/catalog/photos/pyramids.jpg',
      );
    });

    it('does not double the slash when the configured address ends in one', () => {
      const client = clientFor({ ...CONFIGURED, STORAGE_PUBLIC_URL: 'https://cdn.tourpass.com/' });

      expect(client.publicUrl('catalog/photos/pyramids.jpg')).toBe(
        'https://cdn.tourpass.com/catalog/photos/pyramids.jpg',
      );
    });
  });
});

describe('the environment it reads', () => {
  it('refuses a half-set bucket, which would only fail at the first upload', () => {
    expect(() =>
      readEnv({
        ...REQUIRED,
        STORAGE_ENDPOINT: 'http://minio.test:9000',
        STORAGE_BUCKET: 'tourpass',
      }),
    ).toThrow(/STORAGE_ACCESS_KEY_ID/);
  });

  it('treats a blank variable as absent, so a copied .env.example is not a half-set bucket', () => {
    const env = readEnv({ ...REQUIRED, STORAGE_ENDPOINT: '', STORAGE_BUCKET: '' });

    expect(new ConfigService(env).storage).toBeUndefined();
  });
});
