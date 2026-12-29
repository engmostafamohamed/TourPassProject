import { statusFor } from '@tourpass/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { newTotpSecret, totpCodeFor } from '../../src/modules/iam/index.js';
import { hashPassword, SecretBox } from '../../src/platform/crypto/index.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-S03` — a planner edits the days, the photographs and the policies (`TP-56`, test `TP-279`).
 *
 * Every one of the three criteria is a claim about rows, which is why they are here rather than in
 * a unit spec:
 *
 * 1. *the day-by-day plan is saved in order* — the order **is** the day number, so the test that
 *    means anything sends the same days differently and reads `dayNo` back;
 * 2. *a photograph is uploaded, resized and arranged* — bytes through HTTP, a file in the bucket
 *    and a `media_assets` row with measured dimensions, none of which a double can stand in for;
 * 3. *the policies are saved and the booking terms follow* — the half that matters is that
 *    `bookingTermsOf` picks the saved window up, because that column has been read by shipped,
 *    tested code since `TP-34` with no screen ever writing to it.
 *
 * **Criterion 2 runs against whatever storage the environment has.** CI configures no bucket, so
 * the upload answers `STORAGE_UNAVAILABLE` there and the test asserts that *as the criterion* —
 * the refusal is the designed behaviour of a write with nowhere to write (`D66`), not a skip. With
 * MinIO configured the same test stores the file and reads it back. Both paths are asserted, and
 * which one runs is read off the application's own `StorageClient`.
 *
 * It builds everything it reads and deletes it afterwards (`TP-42`, `TP-459`): CI migrates an
 * empty database and never seeds one, and every save here writes an `audit_log` row that
 * `view-the-audit-log.int-spec.ts` reads, so *a suite cleans up what it creates*.
 */

const ADMIN = '/api/v1/admin/programmes';
const SIGN_IN = '/api/v1/admin/auth/sign-in';
const VERIFY = '/api/v1/admin/auth/verify';

const PASSWORD = 'the nile is long';
const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp279.${name}.${run}@example.invalid`;
const slugFor = (name: string): string => `tp279-${run}-${name}`;

const JSON_HEADERS = { 'content-type': 'application/json' };

/** A day as the itinerary form sends one. Only the English title is required of it. */
const day = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  title: { en: 'Karnak at dawn', ar: 'الكرنك عند الفجر' },
  body: { en: 'The temple opens at six.', ar: 'يفتح المعبد في السادسة.' },
  whyWorthIt: null,
  thingsToDo: { en: [], ar: [] },
  placeSlug: null,
  startTime: null,
  length: null,
  lengthUnit: null,
  ...over,
});

/** The whole policy form. The prototype's own field names (`peInfoVals`). */
const policy = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  freeH: 24,
  rules: [],
  noteEn: '',
  noteAr: '',
  meetEn: '',
  meetAr: '',
  endEn: '',
  endAr: '',
  accessEn: '',
  accessAr: '',
  seasonEn: '',
  seasonAr: '',
  pickup: false,
  pickups: [],
  start: null,
  style: 'shared',
  level: 'easy',
  langs: [],
  guideId: null,
  groupMax: null,
  minAge: null,
  bringEn: [],
  bringAr: [],
  faq: [],
  ...over,
});

/** A 1×1 PNG, written out byte by byte so the test depends on no fixture file. */
const onePixelPng = (): Uint8Array =>
  new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00,
    0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00,
    0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01,
    0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);

let api: TestApi;
let planner: Browser;
let viewer: Browser;
let typeCode: string;
let placeSlug: string;
let citySlug: string;
let cityId: string;
let plannerRoleId: string;
let viewerRoleId: string;
let storageConfigured: boolean;

beforeAll(async () => {
  api = await startApi();

  const { StorageClient } = await import('../../src/platform/storage/index.js');
  storageConfigured = api.get(StorageClient).configured;

  for (const code of ['programmes.view', 'programmes.edit'] as const) {
    await api.prisma.permission.upsert({ where: { code }, update: {}, create: { code, module: 'catalog' } });
  }

  typeCode = `tp279-${run}`;
  await api.prisma.programmeType.create({
    data: { code: typeCode, name: { en: 'Planner package', ar: 'باقة المخطط' } },
  });

  citySlug = `tp279-city-${run}`;
  const city = await api.prisma.city.create({
    data: { slug: citySlug, name: { en: 'Luxor', ar: 'الأقصر' } },
  });
  cityId = city.id;

  placeSlug = `tp279-place-${run}`;
  await api.prisma.place.create({
    data: { slug: placeSlug, cityId, name: { en: 'Karnak', ar: 'الكرنك' } },
  });

  const canEdit = await api.prisma.role.create({
    data: { code: `tp279-planner-${run}`, name: { en: 'Planner', ar: 'مخطط' } },
  });
  plannerRoleId = canEdit.id;
  for (const code of ['programmes.view', 'programmes.edit'] as const) {
    await api.prisma.rolePermission.create({
      data: { roleId: plannerRoleId, permissionCode: code, level: code.endsWith('view') ? 'view' : 'edit' },
    });
  }

  const canView = await api.prisma.role.create({
    data: { code: `tp279-viewer-${run}`, name: { en: 'Viewer', ar: 'مشاهد' } },
  });
  viewerRoleId = canView.id;
  await api.prisma.rolePermission.create({
    data: { roleId: viewerRoleId, permissionCode: 'programmes.view', level: 'view' },
  });

  planner = await staff('planner', plannerRoleId);
  viewer = await staff('viewer', viewerRoleId);
});

afterAll(async () => {
  const mine = await api.prisma.programme.findMany({
    where: { slug: { startsWith: `tp279-${run}-` } },
    select: { id: true },
  });
  const ids = mine.map((row) => row.id);

  // In dependency order. `audit_log` has no foreign key to what it describes, on purpose, so
  // nothing clears it for us; `programme_media` and `programme_days` cascade from the programme,
  // and `media_assets` does not — a stored file outlives the programme that listed it.
  await api.prisma.auditLog.deleteMany({ where: { entityId: { in: ids } } });
  await api.prisma.programmeMedia.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.programmeDay.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.programmeCity.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.programme.deleteMany({ where: { id: { in: ids } } });
  await api.prisma.mediaAsset.deleteMany({ where: { storageKey: { contains: `/${run}` } } });
  await api.prisma.mediaAsset.deleteMany({ where: { alt: { path: ['en'], equals: `A test pixel ${run}` } } });
  await api.prisma.place.deleteMany({ where: { slug: placeSlug } });
  await api.prisma.city.deleteMany({ where: { slug: citySlug } });
  await api.prisma.programmeType.deleteMany({ where: { code: typeCode } });

  const addresses = { endsWith: `${run}@example.invalid` };
  const team = await api.prisma.staff.findMany({ where: { email: addresses }, select: { id: true } });
  await api.prisma.auditLog.deleteMany({ where: { entityId: { in: team.map((row) => row.id) } } });
  await api.prisma.staff.deleteMany({ where: { email: addresses } });
  await api.prisma.rolePermission.deleteMany({ where: { roleId: { in: [plannerRoleId, viewerRoleId] } } });
  await api.prisma.role.deleteMany({ where: { id: { in: [plannerRoleId, viewerRoleId] } } });
  await api.close();
});

describe('TP-56 criterion 1: the day-by-day plan', () => {
  it('TP-56 numbers the days from the order they were sent in, and renumbers on a reorder', async () => {
    const id = await draft('plan');

    const first = await planner.call<{ version: number; days: number }>(`${ADMIN}/${id}/itinerary`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        version: 1,
        days: [
          day({ title: { en: 'Arrive in Luxor', ar: 'الوصول إلى الأقصر' } }),
          day({ title: { en: 'Karnak at dawn', ar: 'الكرنك عند الفجر' }, placeSlug, startTime: '06:00' }),
          day({ title: { en: 'Sail to Aswan', ar: 'الإبحار إلى أسوان' } }),
        ],
      }),
    });

    expect(first.status).toBe(200);
    expect(first.body).toEqual({ version: 2, days: 3 });

    const loaded = await planner.call<{
      version: number;
      itinerary: {
        dayNo: number;
        title: { en: string };
        placeSlug: string | null;
        startTime: string | null;
      }[];
    }>(`${ADMIN}/${id}`);

    expect(loaded.body.itinerary.map((entry) => [entry.dayNo, entry.title.en])).toEqual([
      [1, 'Arrive in Luxor'],
      [2, 'Karnak at dawn'],
      [3, 'Sail to Aswan'],
    ]);
    // The place and the time are the language-neutral half of a day, kept on the day itself.
    expect(loaded.body.itinerary[1]?.placeSlug).toBe(placeSlug);
    expect(loaded.body.itinerary[1]?.startTime).toBe('06:00');

    // Reordering is the same days in a different order. Nothing carries a day number.
    const reordered = await planner.call<{ days: number }>(`${ADMIN}/${id}/itinerary`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        version: loaded.body.version,
        days: [
          day({ title: { en: 'Sail to Aswan', ar: 'الإبحار إلى أسوان' } }),
          day({ title: { en: 'Arrive in Luxor', ar: 'الوصول إلى الأقصر' } }),
        ],
      }),
    });

    expect(reordered.status).toBe(200);
    expect(reordered.body.days).toBe(2);

    const again = await planner.call<{ itinerary: { dayNo: number; title: { en: string } }[] }>(
      `${ADMIN}/${id}`,
    );

    expect(again.body.itinerary.map((entry) => [entry.dayNo, entry.title.en])).toEqual([
      [1, 'Sail to Aswan'],
      [2, 'Arrive in Luxor'],
    ]);
  });

  it('TP-56 drops a card nobody wrote in and refuses a paragraph with no heading', async () => {
    const id = await draft('empty-cards');

    const saved = await planner.call<{ days: number }>(`${ADMIN}/${id}/itinerary`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        version: 1,
        days: [
          day(),
          // Nothing at all: a planner who added a row and changed their mind.
          day({ title: { en: '', ar: '' }, body: null }),
        ],
      }),
    });

    expect(saved.status).toBe(200);
    expect(saved.body.days).toBe(1);

    const refused = await planner.call<{ details: { fields: { path: string; reason: string }[] } }>(
      `${ADMIN}/${id}/itinerary`,
      {
        method: 'PUT',
        headers: JSON_HEADERS,
        // Written in, but with no heading — which is the prototype's own `peErrDayTitle`.
        body: JSON.stringify({ version: 2, days: [day({ title: { en: '', ar: '' } })] }),
      },
    );

    expect(refused.status).toBe(422);
    expect(refused.body.details.fields[0]).toMatchObject({ path: 'days.0.title.en' });
  });

  it('TP-56 refuses a day that names a place there is none of, and writes nothing', async () => {
    const id = await draft('unknown-place');

    const refused = await planner.call<{ code: string; details: { fields: { path: string }[] } }>(
      `${ADMIN}/${id}/itinerary`,
      {
        method: 'PUT',
        headers: JSON_HEADERS,
        body: JSON.stringify({ version: 1, days: [day({ placeSlug: 'nowhere-at-all' })] }),
      },
    );

    // 422 and not 404: the route is about the programme, and a slug inside the body that names
    // nothing is a field somebody filled in wrongly (`D51`). The photograph check below agrees.
    expect(refused.status).toBe(422);
    expect(refused.body.details.fields[0]?.path).toBe('days.0.placeSlug');

    const after = await planner.call<{ version: number; itinerary: unknown[] }>(`${ADMIN}/${id}`);
    expect(after.body.version).toBe(1);
    expect(after.body.itinerary).toEqual([]);
  });

  it('TP-56 refuses the second of two saves holding the same version, and keeps the first', async () => {
    const id = await draft('two-planners');

    const mine = JSON.stringify({ version: 1, days: [day({ title: { en: 'Mine', ar: '' } })] });
    const theirs = JSON.stringify({ version: 1, days: [day({ title: { en: 'Theirs', ar: '' } })] });

    const won = await planner.call(`${ADMIN}/${id}/itinerary`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: mine,
    });
    expect(won.status).toBe(200);

    const lost = await planner.call<{
      code: string;
      details: { sentVersion: number; currentVersion: number };
    }>(`${ADMIN}/${id}/itinerary`, { method: 'PUT', headers: JSON_HEADERS, body: theirs });

    expect(lost.status).toBe(409);
    expect(lost.body.code).toBe('VERSION_CONFLICT');
    expect(lost.body.details).toMatchObject({ sentVersion: 1, currentVersion: 2 });

    // The half that matters: the first planner's work is still there.
    const after = await planner.call<{ itinerary: { title: { en: string } }[] }>(`${ADMIN}/${id}`);
    expect(after.body.itinerary.map((entry) => entry.title.en)).toEqual(['Mine']);
  });
});

describe('TP-56 criterion 3: the policies, and the booking terms that read them', () => {
  it('TP-56 saves the whole form and the booking terms follow it', async () => {
    const id = await draft('policy');

    const saved = await planner.call<{ version: number }>(`${ADMIN}/${id}/policies`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        version: 1,
        policy: policy({
          freeH: 0,
          rules: [
            { days: 14, pct: 25 },
            { days: 30, pct: 50 },
          ],
          meetEn: 'Luxor airport, arrivals hall.',
          meetAr: 'مطار الأقصر، صالة الوصول.',
          bringEn: ['A sunhat', '', '  '],
          bringAr: ['قبعة للشمس'],
          level: 'moderate',
          groupMax: 16,
        }),
      }),
    });

    expect(saved.status).toBe(200);
    expect(saved.body.version).toBe(2);

    const loaded = await planner.call<{
      policy: { freeH: number; rules: { days: number; pct: number }[]; bringEn: string[]; level: string };
    }>(`${ADMIN}/${id}`);

    expect(loaded.body.policy.freeH).toBe(0);
    // Sorted by the command, so the highest step a date meets is the first one it matches.
    expect(loaded.body.policy.rules).toEqual([
      { days: 30, pct: 50 },
      { days: 14, pct: 25 },
    ]);
    // Blank lines are dropped on the way in: a form with three boxes and one filled is one line.
    expect(loaded.body.policy.bringEn).toEqual(['A sunhat']);
    expect(loaded.body.policy.level).toBe('moderate');

    // The claim this criterion is really about. `bookingTermsOf` has read this column since
    // `TP-34` and nothing has ever written to it, so the two halves have never met until now.
    const { bookingTermsOf } = await import('../../src/modules/catalog/domain/booking-terms.js');
    const row = await api.prisma.programme.findUniqueOrThrow({
      where: { id },
      select: { policy: true, depositPct: true, balanceDueDays: true },
    });
    const terms = bookingTermsOf(row);

    expect(terms.freeCancellationHours).toBe(0);
    expect(terms.refundTiers).toEqual([
      { days: 30, pct: 50 },
      { days: 14, pct: 25 },
    ]);
  });

  it('TP-56 refuses two refund steps at the same number of days', async () => {
    const id = await draft('same-day-tiers');

    const refused = await planner.call<{ details: { fields: { path: string; reason: string }[] } }>(
      `${ADMIN}/${id}/policies`,
      {
        method: 'PUT',
        headers: JSON_HEADERS,
        body: JSON.stringify({
          version: 1,
          policy: policy({
            freeH: 0,
            rules: [
              { days: 14, pct: 25 },
              { days: 14, pct: 40 },
            ],
          }),
        }),
      },
    );

    expect(refused.status).toBe(422);
    expect(refused.body.details.fields[0]?.reason).toBe('duplicate_tier');
  });

  it('TP-56 refuses a pickup in a city the programme does not visit', async () => {
    const id = await draft('stray-pickup');

    const refused = await planner.call<{ details: { fields: { path: string; reason: string }[] } }>(
      `${ADMIN}/${id}/policies`,
      {
        method: 'PUT',
        headers: JSON_HEADERS,
        body: JSON.stringify({
          version: 1,
          policy: policy({
            pickup: true,
            pickups: [{ citySlug, text: { en: 'Hotel lobby', ar: 'بهو الفندق' }, time: '07:15' }],
          }),
        }),
      },
    );

    expect(refused.status).toBe(422);
    expect(refused.body.details.fields[0]?.path).toBe('pickups.0.citySlug');
  });
});

describe('TP-56 criterion 2: the photographs', () => {
  it('TP-56 stores an uploaded image, or refuses when there is nowhere to store it', async () => {
    const id = await draft('photo');

    const uploaded = await planner.call<{
      mediaId: string;
      url: string;
      width: number;
      height: number;
      code: string;
    }>(`${ADMIN}/${id}/photos?altEn=${encodeURIComponent(`A test pixel ${run}`)}`, {
      method: 'POST',
      headers: { 'content-type': 'image/png' },
      body: onePixelPng(),
    });

    if (!storageConfigured) {
      // CI configures no bucket. A write cannot report `skipped` the way a read does: a save that
      // stored nothing and said it had succeeded is a published programme with a missing picture
      // and nobody with a reason to look (`D66`).
      // 503 and not 409: nothing about the request is wrong and retrying it later may well work.
      // The number is read from the one table that decides it rather than written again here —
      // asserting it twice is how a status and its code drift apart.
      expect(uploaded.status).toBe(statusFor('STORAGE_UNAVAILABLE'));
      expect(uploaded.body.code).toBe('STORAGE_UNAVAILABLE');

      return;
    }

    expect(uploaded.status).toBe(201);
    expect(uploaded.body.width).toBe(1);
    expect(uploaded.body.height).toBe(1);
    expect(uploaded.body.url).toContain(uploaded.body.mediaId.slice(0, 8));

    const asset = await api.prisma.mediaAsset.findUniqueOrThrow({ where: { id: uploaded.body.mediaId } });
    expect(asset.visibility).toBe('public');
    // The folder is the programme's, so one trip's files are together in the bucket.
    expect(asset.storageKey).toContain(`catalog/programmes/${id}/`);

    // It is in the bucket and on no programme until a save lists it.
    const before = await planner.call<{ photos: unknown[] }>(`${ADMIN}/${id}`);
    expect(before.body.photos).toEqual([]);

    const listed = await planner.call<{ version: number; photos: number }>(`${ADMIN}/${id}/photos`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        version: 1,
        photos: [{ mediaId: uploaded.body.mediaId, caption: { en: 'Karnak', ar: 'الكرنك' } }],
      }),
    });

    expect(listed.status).toBe(200);
    expect(listed.body).toEqual({ version: 2, photos: 1 });

    const after = await planner.call<{
      photos: { mediaId: string; url: string | null; caption: { en: string } | null }[];
    }>(`${ADMIN}/${id}`);

    expect(after.body.photos).toHaveLength(1);
    expect(after.body.photos[0]?.mediaId).toBe(uploaded.body.mediaId);
    expect(after.body.photos[0]?.caption?.en).toBe('Karnak');
    expect(after.body.photos[0]?.url).toBe(uploaded.body.url);

    // Taking it off the programme leaves the file alone: a city tile may point at the same one.
    const emptied = await planner.call(`${ADMIN}/${id}/photos`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ version: 2, photos: [] }),
    });

    expect(emptied.status).toBe(200);
    expect(await api.prisma.mediaAsset.count({ where: { id: uploaded.body.mediaId } })).toBe(1);
  });

  it('TP-56 refuses a body that is not an image, whatever it says it is', async () => {
    const id = await draft('not-an-image');

    const refused = await planner.call<{ details: { fields: { path: string; reason: string }[] } }>(
      `${ADMIN}/${id}/photos?altEn=A%20PDF%20in%20disguise`,
      { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: '%PDF-1.7 not a picture' },
    );

    expect(refused.status).toBe(422);
    expect(refused.body.details.fields[0]).toMatchObject({ path: 'file', reason: 'not_an_image' });
  });

  it('TP-56 refuses an upload with no description of what it shows', async () => {
    const id = await draft('no-alt');

    const refused = await planner.call<{ details: { fields: { path: string }[] } }>(`${ADMIN}/${id}/photos`, {
      method: 'POST',
      headers: { 'content-type': 'image/png' },
      body: onePixelPng(),
    });

    expect(refused.status).toBe(422);
    expect(refused.body.details.fields[0]?.path).toBe('altEn');
  });

  it('TP-56 refuses listing a photograph that has not been uploaded', async () => {
    const id = await draft('ghost-photo');

    const refused = await planner.call<{ code: string; details: { fields: { reason: string }[] } }>(
      `${ADMIN}/${id}/photos`,
      {
        method: 'PUT',
        headers: JSON_HEADERS,
        body: JSON.stringify({
          version: 1,
          photos: [{ mediaId: '01939999-0000-7000-8000-000000000999', caption: null }],
        }),
      },
    );

    expect(refused.status).toBe(422);
    expect(refused.body.details.fields[0]?.reason).toBe('unknown_photo');
  });
});

describe('TP-56: who may edit', () => {
  it('TP-56 refuses all three saves to a role that only reaches view, and everything to nobody', async () => {
    const id = await draft('permissions');
    const body = JSON.stringify({ version: 1, days: [day()] });

    // It can read — that is what `programmes.view` is.
    expect((await viewer.call(`${ADMIN}/${id}`)).status).toBe(200);

    const saves = await Promise.all([
      viewer.call(`${ADMIN}/${id}/itinerary`, { method: 'PUT', headers: JSON_HEADERS, body }),
      viewer.call(`${ADMIN}/${id}/policies`, {
        method: 'PUT',
        headers: JSON_HEADERS,
        body: JSON.stringify({ version: 1, policy: policy() }),
      }),
      viewer.call(`${ADMIN}/${id}/photos`, {
        method: 'PUT',
        headers: JSON_HEADERS,
        body: JSON.stringify({ version: 1, photos: [] }),
      }),
      viewer.call(`${ADMIN}/${id}/photos?altEn=Nope`, {
        method: 'POST',
        headers: { 'content-type': 'image/png' },
        body: onePixelPng(),
      }),
    ]);

    expect(saves.map((reply) => reply.status)).toEqual([403, 403, 403, 403]);

    const anonymous = api.browser();
    expect(
      (await anonymous.call(`${ADMIN}/${id}/itinerary`, { method: 'PUT', headers: JSON_HEADERS, body }))
        .status,
    ).toBe(401);
  });
});

/** A draft to edit, created through the same route a planner uses. */
async function draft(name: string): Promise<string> {
  const created = await planner.call<{ id: string }>(ADMIN, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({
      slug: slugFor(name),
      type: typeCode,
      title: { en: `Programme ${name}`, ar: '' },
    }),
  });

  return created.body.id;
}

async function staff(name: string, roleId: string): Promise<Browser> {
  const secret = newTotpSecret();
  const email = addressFor(name);

  await api.prisma.staff.create({
    data: {
      email,
      name: `Test ${name} ${run}`,
      passwordHash: await hashPassword(PASSWORD),
      roleId,
      status: 'active',
      twoFactorOn: true,
      totpSecretEncrypted: api.get(SecretBox).encrypt(secret),
    },
  });

  const browser = api.browser();
  const started = await browser.call<{ challengeToken: string }>(SIGN_IN, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  await browser.call(VERIFY, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ challengeToken: started.body.challengeToken, code: totpCodeFor(secret) }),
  });

  return browser;
}
