import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `TP-452` — a city and a place carry a photograph, and its address comes from the environment.
 *
 * Here rather than beside the queries because the thing worth proving is not the mapping, which
 * a unit test covers, but that **nothing anywhere writes a URL down**: the same stored row is
 * served from two different addresses by moving one variable, with no code and no rebuild. A
 * unit test of `publicUrl` cannot show that — it is a claim about what reaches a page.
 *
 * It builds its own city, place and asset and deletes them again. `backend-ci.yml` migrates an
 * empty database and never seeds it, and an integration test that reads a seeded row is green
 * only on the machine it was written on.
 *
 * The bucket variables are set here, before the application is built, for the same reason
 * `sign-in-rate-limit.int-spec.ts` sets its limit there: `ConfigService` reads the environment
 * once, in its constructor. CI sets none of them, so this file is also the only place in the
 * suite where storage is configured at all — which is the honest state, since CI runs no MinIO
 * and `publicUrl` needs no bucket to exist.
 */

const CITIES = '/api/v1/website/cities';
const PLACES = '/api/v1/website/places';

/** Where a browser is told to fetch a photograph from, for this run. */
const PUBLIC_URL = 'https://cdn.test.invalid/tourpass';

const STORAGE = {
  STORAGE_ENDPOINT: 'http://minio.test.invalid:9000',
  STORAGE_BUCKET: 'tourpass',
  STORAGE_ACCESS_KEY_ID: 'an-access-key-id',
  STORAGE_SECRET_ACCESS_KEY: 'a-secret-access-key',
  STORAGE_PUBLIC_URL: PUBLIC_URL,
};

/** Unique per run, so a re-run never trips over rows the last one left behind. */
const run = Date.now().toString(36);
const WITH_PHOTO = `tp452-with-${run}`;
const WITHOUT_PHOTO = `tp452-without-${run}`;
const PLACE = `tp452-place-${run}`;
const STORAGE_KEY = `catalog/photos/tp452-${run}.jpg`;

const ALT = { en: 'A test photograph', ar: 'صورة اختبارية' };
const WIDTH = 1000;
const HEIGHT = 746;

/** The environment as it was before this file touched it. */
const before = new Map<string, string | undefined>();

let api: TestApi;
let assetId: string;

interface PhotoBody {
  url: string;
  alt: { en: string; ar: string } | null;
  width: number | null;
  height: number | null;
}

interface CityBody {
  slug: string;
  photo: PhotoBody | null;
}

interface PlaceBody {
  slug: string;
  photo: PhotoBody | null;
}

async function startWith(env: Record<string, string>): Promise<TestApi> {
  for (const [name, value] of Object.entries(env)) process.env[name] = value;
  return startApi();
}

beforeAll(async () => {
  for (const name of Object.keys(STORAGE)) before.set(name, process.env[name]);

  api = await startWith(STORAGE);

  const asset = await api.prisma.mediaAsset.create({
    data: {
      storageKey: STORAGE_KEY,
      mime: 'image/jpeg',
      bytes: 123_456,
      width: WIDTH,
      height: HEIGHT,
      alt: ALT,
      visibility: 'public',
    },
  });
  assetId = asset.id;

  const city = await api.prisma.city.create({
    data: { slug: WITH_PHOTO, name: { en: 'With', ar: 'مع' }, photoId: assetId },
  });
  await api.prisma.city.create({
    data: { slug: WITHOUT_PHOTO, name: { en: 'Without', ar: 'بدون' } },
  });
  await api.prisma.place.create({
    data: { cityId: city.id, slug: PLACE, name: { en: 'A sight', ar: 'معلم' }, photoId: assetId },
  });
});

afterAll(async () => {
  // Places and cities first: both point at the asset, and the asset points at nothing.
  await api.prisma.place.deleteMany({ where: { slug: PLACE } });
  await api.prisma.city.deleteMany({ where: { slug: { in: [WITH_PHOTO, WITHOUT_PHOTO] } } });
  await api.prisma.mediaAsset.deleteMany({ where: { id: assetId } });
  await api.close();

  for (const [name, value] of before) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

const cityNamed = async (slug: string): Promise<CityBody | undefined> => {
  const { body } = await api.browser().call<CityBody[]>(CITIES);
  return body.find((city) => city.slug === slug);
};

describe('TP-452: a city answers with its photograph', () => {
  it('sends the whole address, the alt text in both languages and the real size', async () => {
    const city = await cityNamed(WITH_PHOTO);

    expect(city?.photo).toEqual({
      // Built from STORAGE_PUBLIC_URL and the stored key, never written down anywhere.
      url: `${PUBLIC_URL}/${STORAGE_KEY}`,
      alt: ALT,
      // The dimensions are what let a page reserve the space before the bytes arrive.
      width: WIDTH,
      height: HEIGHT,
    });
  });

  it('answers null for a city with none, rather than leaving the field out', async () => {
    // Three of the ten real cities are in this state: the prototype names a file for Hurghada,
    // Marsa Alam and Bahariya and never bundled it. A missing key would read as "not supported"
    // in the page; `null` reads as "there is none", which is what it is.
    const city = await cityNamed(WITHOUT_PHOTO);

    expect(city).toHaveProperty('photo', null);
  });
});

describe('TP-452: a place answers with its photograph', () => {
  it('sends the same shape as a city, from the same stored asset', async () => {
    const { body } = await api.browser().call<PlaceBody[]>(PLACES);
    const place = body.find((item) => item.slug === PLACE);

    expect(place?.photo?.url).toBe(`${PUBLIC_URL}/${STORAGE_KEY}`);
    expect(place?.photo?.alt).toEqual(ALT);
  });
});

describe('TP-452: the address follows the environment and nothing else', () => {
  it('serves the same stored row from a different host when STORAGE_PUBLIC_URL moves', async () => {
    // The point of the whole design: putting the catalogue behind a CDN is one variable and a
    // restart. Nothing in the database, in any page or in any bundle holds a hostname.
    const moved = 'https://photos.elsewhere.invalid';
    const second = await startWith({ ...STORAGE, STORAGE_PUBLIC_URL: moved });

    try {
      const { body } = await second.browser().call<CityBody[]>(CITIES);
      const city = body.find((item) => item.slug === WITH_PHOTO);

      expect(city?.photo?.url).toBe(`${moved}/${STORAGE_KEY}`);
    } finally {
      await second.close();
      process.env['STORAGE_PUBLIC_URL'] = PUBLIC_URL;
    }
  });

  it('answers no photograph at all when no bucket is configured', async () => {
    // A clone with no MinIO running has rows whose bytes are nowhere. A URL pointing at nothing
    // is worse than none: the page reserves the space and then shows a broken image.
    for (const name of Object.keys(STORAGE)) delete process.env[name];
    const unconfigured = await startApi();

    try {
      const { body } = await unconfigured.browser().call<CityBody[]>(CITIES);

      expect(body.find((item) => item.slug === WITH_PHOTO)?.photo).toBeNull();
    } finally {
      await unconfigured.close();
      for (const [name, value] of Object.entries(STORAGE)) process.env[name] = value;
    }
  });
});
