import type { StorageClient } from '../../../platform/storage/index.js';

/** A photograph a page can render without a second request and without a layout jump. */
export interface Photo {
  /**
   * The whole address, built by the API from `STORAGE_PUBLIC_URL`.
   *
   * The API sends the address and never a bare key, so moving the catalogue behind a CDN is
   * one environment variable and no change to any page. A page that joined a base URL to a key
   * would be a page that has to be redeployed to follow the bucket.
   */
  url: string;
  /** What the photograph shows, for somebody who cannot see it. Both languages. */
  alt: { en: string; ar: string } | null;
  /** The real size of the file, so the space is reserved before the bytes arrive. */
  width: number | null;
  height: number | null;
}

/** What a query has to select to be able to call `photoFrom`. */
export const PHOTO_SELECT = {
  storageKey: true,
  alt: true,
  width: true,
  height: true,
} as const;

/** The columns `PHOTO_SELECT` asks for. */
export interface PhotoRow {
  storageKey: string;
  alt: unknown;
  width: number | null;
  height: number | null;
}

/**
 * A stored asset as a page can use it, or `null`.
 *
 * Null in two cases that are one answer to a page: the row has no photograph, and no bucket is
 * configured at all — a clone with no MinIO running has rows whose bytes are nowhere, and a URL
 * pointing at nothing is worse than no URL, because the page would reserve the space and then
 * show a broken image.
 */
export function photoFrom(row: PhotoRow | null, storage: StorageClient): Photo | null {
  if (!row || !storage.configured) return null;

  return {
    url: storage.publicUrl(row.storageKey),
    alt: (row.alt as { en: string; ar: string } | null) ?? null,
    width: row.width,
    height: row.height,
  };
}
