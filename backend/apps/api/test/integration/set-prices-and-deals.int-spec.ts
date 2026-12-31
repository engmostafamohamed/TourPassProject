import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Prisma } from '../../src/generated/prisma/client.js';

import { newTotpSecret, totpCodeFor } from '../../src/modules/iam/index.js';
import {
  BALANCE_DAYS_KEY,
  COMPANY_DEFAULT_TERMS,
  DEPOSIT_PCT_KEY,
} from '../../src/modules/settings/index.js';
import { hashPassword, SecretBox } from '../../src/platform/crypto/index.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-S05` — a planner sets prices, seasons and deals (`TP-58`, test `TP-328`).
 *
 * Three criteria, and every one of them needs a real database:
 *
 * 1. *each rule can be edited and a quote preview shows the effect before saving* — the preview
 *    prices a rule set the database does not hold, the saved rules are unchanged afterwards, and
 *    then the same rules are saved and **the public quote answers the figure the preview gave**.
 *    That last assertion is the one no unit test can make, and it is the whole argument for the
 *    preview going through the same arithmetic rather than its own.
 * 2. *a deal's percentage, end time, rolling countdown and seat limit* — round-tripped, with a
 *    rolling deal publishing **no** end time to a visitor while the admin still reads the one it
 *    holds, and `seats_sold` surviving a save.
 * 3. *the programme's deposit and balance days override the company defaults* — a settings row is
 *    changed and the same programme quotes the new figure with no restart, then the programme is
 *    given its own and quotes that instead.
 *
 * It builds everything it reads and deletes it afterwards (`TP-42`, `TP-459`). CI migrates an
 * empty database and never seeds one, and **this suite writes `settings` rows that every other
 * suite reads**, so it puts them back whatever happens.
 */

const ADMIN = '/api/v1/admin/programmes';
const SIGN_IN = '/api/v1/admin/auth/sign-in';
const VERIFY = '/api/v1/admin/auth/verify';

const PASSWORD = 'the nile is long';
const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp328.${name}.${run}@example.invalid`;
const slugFor = (name: string): string => `tp328-${run}-${name}`;

const BASE = 100_000;

/** Nothing configured: every switch off, which is what all twelve seeded programmes look like. */
const noRules = () => ({
  child: { on: false, ageFrom: 2, ageTo: 11, pct: 70 },
  single: { on: false, amountMinor: 0 },
  seasons: [] as { from: string; to: string | null; pct: number }[],
  tiers: [] as { minPax: number; pct: number }[],
  vehicle: { on: false, amountMinor: 0, capacity: 4 },
});

const noDeal = () => ({ offPct: 0, endsAt: null, rolling: false, seatLimit: null, active: false });
const noTerms = () => ({ depositPct: null, balanceDueDays: null, reminderDays: null });

let api: TestApi;
let planner: Browser;
let viewer: Browser;
let typeCode: string;
let plannerRoleId: string;
let viewerRoleId: string;
let programmeId: string;
let programmeSlug: string;
let version = 1;
let companyRowsBefore: Prisma.SettingCreateManyInput[] = [];

beforeAll(async () => {
  api = await startApi();

  for (const code of ['programmes.view', 'programmes.edit'] as const) {
    await api.prisma.permission.upsert({ where: { code }, update: {}, create: { code, module: 'catalog' } });
  }

  typeCode = `tp328-${run}`;
  await api.prisma.programmeType.create({
    data: { code: typeCode, name: { en: 'Priced package', ar: 'باقة مسعّرة' } },
  });

  const canEdit = await api.prisma.role.create({
    data: { code: `tp328-planner-${run}`, name: { en: 'Planner', ar: 'مخطط' } },
  });
  plannerRoleId = canEdit.id;
  for (const code of ['programmes.view', 'programmes.edit'] as const) {
    await api.prisma.rolePermission.create({
      data: { roleId: plannerRoleId, permissionCode: code, level: code.endsWith('view') ? 'view' : 'edit' },
    });
  }

  const canView = await api.prisma.role.create({
    data: { code: `tp328-viewer-${run}`, name: { en: 'Viewer', ar: 'مشاهد' } },
  });
  viewerRoleId = canView.id;
  await api.prisma.rolePermission.create({
    data: { roleId: viewerRoleId, permissionCode: 'programmes.view', level: 'view' },
  });

  planner = await staff('planner', plannerRoleId);
  viewer = await staff('viewer', viewerRoleId);

  // Published, so the public quote can be asked the same questions the preview is.
  programmeSlug = slugFor('priced');
  const programme = await api.prisma.programme.create({
    data: {
      slug: programmeSlug,
      type: { connect: { code: typeCode } },
      status: 'published',
      title: { en: 'A priced trip', ar: 'رحلة مسعّرة' },
      days: 5,
      nights: 4,
      basePriceMinor: BASE,
      currency: 'USD',
      // Null on all three, so the company's figures apply. This is the state `pnpm db:seed`
      // leaves every programme in, and criterion 3 is about what happens from here.
      depositPct: null,
      balanceDueDays: null,
      reminderDays: null,
    },
    select: { id: true, version: true },
  });
  programmeId = programme.id;
  version = programme.version;

  // What the company's rows said before this suite touched them. A seeded development database
  // holds all three; CI holds none, because `backend-ci.yml` migrates an empty database and never
  // seeds it. Captured rather than assumed, so `afterAll` can put back whichever of the two it is.
  const rows = await api.prisma.setting.findMany({
    where: { settingKey: { in: [DEPOSIT_PCT_KEY, BALANCE_DAYS_KEY] } },
    select: { settingKey: true, value: true },
  });

  // A read gives `JsonValue`, which includes `null`; a write refuses it and wants `Prisma.JsonNull`
  // (`TP-461` found the same thing one column over). The column is NOT NULL, so the JSON value
  // `null` is the case being translated here, not a missing row.
  companyRowsBefore = rows.map((row) => ({
    settingKey: row.settingKey,
    value: row.value === null ? Prisma.JsonNull : row.value,
  }));
});

afterAll(async () => {
  await api.prisma.deal.deleteMany({ where: { programmeId } });
  await api.prisma.pricingRule.deleteMany({ where: { programmeId } });
  await api.prisma.auditLog.deleteMany({ where: { entityId: programmeId } });
  await api.prisma.programme.deleteMany({ where: { id: programmeId } });
  await api.prisma.programmeType.deleteMany({ where: { code: typeCode } });

  // The company's figures are shared by every suite and by the seed, so they go back exactly as
  // they were — which is **not** the same as being deleted. Deleting a row this suite overwrote
  // is a second change, not a cleanup: on a seeded database it leaves every quote in the product
  // falling back to `COMPANY_DEFAULT_TERMS` with nothing saying why (found by a walk-through,
  // `TP-58`). Absent is restored as absent, which is what CI starts from.
  await api.prisma.setting.deleteMany({ where: { settingKey: { in: [DEPOSIT_PCT_KEY, BALANCE_DAYS_KEY] } } });
  if (companyRowsBefore.length > 0) {
    await api.prisma.setting.createMany({ data: companyRowsBefore });
  }

  const addresses = { endsWith: `${run}@example.invalid` };
  const team = await api.prisma.staff.findMany({ where: { email: addresses }, select: { id: true } });
  await api.prisma.auditLog.deleteMany({ where: { entityId: { in: team.map((row) => row.id) } } });
  await api.prisma.staff.deleteMany({ where: { email: addresses } });
  await api.prisma.rolePermission.deleteMany({ where: { roleId: { in: [plannerRoleId, viewerRoleId] } } });
  await api.prisma.role.deleteMany({ where: { id: { in: [plannerRoleId, viewerRoleId] } } });
  await api.close();
});

describe('TP-58 criterion 1: a preview shows the effect before anything is saved', () => {
  it('TP-58 prices rules the database does not hold, and writes none of them', async () => {
    const preview = await planner.call<{ totalMinor: number; adultMinor: number; seasonPct: number }>(
      `${ADMIN}/${programmeId}/pricing/preview`,
      body({
        pricing: { ...noRules(), seasons: [{ from: '2027-07-01', to: '2027-08-31', pct: 30 }] },
        dealOffPct: 0,
        terms: noTerms(),
        adults: 2,
        children: 0,
        singleRooms: 0,
        date: '2027-07-15',
      }),
    );

    expect(preview.status).toBe(200);
    // $1,000 × 1.30 × 2 adults.
    expect(preview.body.adultMinor).toBe(130_000);
    expect(preview.body.totalMinor).toBe(260_000);
    expect(preview.body.seasonPct).toBe(30);

    // And nothing was written, which is the half the word "preview" is carrying.
    const stored = await api.prisma.pricingRule.count({ where: { programmeId } });
    expect(stored).toBe(0);
  });

  it('TP-58 agrees with the public quote once the same rules are saved', async () => {
    const pricing = {
      ...noRules(),
      child: { on: true, ageFrom: 2, ageTo: 11, pct: 50 },
      single: { on: true, amountMinor: 20_000 },
      tiers: [{ minPax: 4, pct: 10 }],
    };
    const ask = { adults: 3, children: 1, singleRooms: 1, date: null };

    const preview = await planner.call<{ totalMinor: number; depositMinor: number }>(
      `${ADMIN}/${programmeId}/pricing/preview`,
      body({ pricing, dealOffPct: 0, terms: noTerms(), ...ask }),
    );

    expect(preview.status).toBe(200);

    await save({ pricing, deal: noDeal(), terms: noTerms() });

    const quoted = await api
      .browser()
      .call<{ totalMinor: number; depositMinor: number }>(
        `/api/v1/website/programmes/${programmeSlug}/quote?adults=3&children=1&singleRooms=1`,
      );

    expect(quoted.status).toBe(200);
    // The assertion the whole design rests on: one arithmetic, asked from two directions.
    expect(quoted.body.totalMinor).toBe(preview.body.totalMinor);
    expect(quoted.body.depositMinor).toBe(preview.body.depositMinor);
  });

  it.each([
    ['a child at half price', { child: { on: true, ageFrom: 2, ageTo: 11, pct: 50 } }, 250_000],
    ['a single-room supplement', { single: { on: true, amountMinor: 20_000 } }, 320_000],
    ['a group tier', { tiers: [{ minPax: 3, pct: 10 }] }, 270_000],
    ['a private vehicle', { vehicle: { on: true, amountMinor: 24_000, capacity: 2 } }, 48_000],
  ])('TP-58 %s changes what three travellers pay', async (_what, over, expected) => {
    // Three adults at $1,000 is $300,000 with no rule at all; each row says what its rule does to
    // that. The child case asks for two adults and a child, which is the only way a child rule can
    // show: a party of three adults is three adults whatever the child price says.
    const isChild = 'child' in over;
    const preview = await planner.call<{ totalMinor: number }>(
      `${ADMIN}/${programmeId}/pricing/preview`,
      body({
        pricing: { ...noRules(), ...over },
        dealOffPct: 0,
        terms: noTerms(),
        adults: isChild ? 2 : 3,
        children: isChild ? 1 : 0,
        singleRooms: 'single' in over ? 1 : 0,
        date: null,
      }),
    );

    expect(preview.status).toBe(200);
    expect(preview.body.totalMinor).toBe(expected);
  });

  it('refuses a preview for a programme nobody has, and never 403s a reader', async () => {
    const unknown = await planner.call(
      `${ADMIN}/00000000-0000-7000-8000-000000000000/pricing/preview`,
      body({
        pricing: noRules(),
        dealOffPct: 0,
        terms: noTerms(),
        adults: 2,
        children: 0,
        singleRooms: 0,
        date: null,
      }),
    );

    expect(unknown.status).toBe(404);

    // A viewer may ask what the prices come to: it writes nothing, so `programmes.view` is the
    // honest permission for it.
    const asViewer = await viewer.call<{ totalMinor: number }>(
      `${ADMIN}/${programmeId}/pricing/preview`,
      body({
        pricing: noRules(),
        dealOffPct: 0,
        terms: noTerms(),
        adults: 2,
        children: 0,
        singleRooms: 0,
        date: null,
      }),
    );

    expect(asViewer.status).toBe(200);
    expect(asViewer.body.totalMinor).toBe(200_000);
  });
});

describe('TP-58 criterion 2: the deal', () => {
  it('TP-58 round-trips its percentage, end time, rolling switch and seat limit', async () => {
    const endsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

    await save({
      pricing: noRules(),
      deal: { offPct: 15, endsAt, rolling: false, seatLimit: 20, active: true },
      terms: noTerms(),
    });

    const read = await planner.call<{
      deal: { offPct: number; endsAt: string | null; seatLimit: number | null };
    }>(`${ADMIN}/${programmeId}/pricing`);

    expect(read.status).toBe(200);
    expect(read.body.deal).toMatchObject({ offPct: 15, endsAt, rolling: false, seatLimit: 20, active: true });

    // And a visitor is charged it: $1,000 less 15 % is $850.
    const quoted = await api
      .browser()
      .call<{ adultMinor: number; dealOffPct: number }>(
        `/api/v1/website/programmes/${programmeSlug}/quote?adults=1`,
      );

    expect(quoted.body.dealOffPct).toBe(15);
    expect(quoted.body.adultMinor).toBe(85_000);
  });

  it('TP-58 publishes no countdown for a rolling deal, while the planner still reads the time they set', async () => {
    const endsAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

    await save({
      pricing: noRules(),
      deal: { offPct: 15, endsAt, rolling: true, seatLimit: null, active: true },
      terms: noTerms(),
    });

    const read = await planner.call<{ deal: { endsAt: string | null; rolling: boolean } }>(
      `${ADMIN}/${programmeId}/pricing`,
    );

    expect(read.body.deal.endsAt).toBe(endsAt);
    expect(read.body.deal.rolling).toBe(true);

    // A clock that never reaches zero is a lie about scarcity, so the website is told nothing.
    const quoted = await api
      .browser()
      .call<{ deal: { offPct: number; endsAt: string | null } | null }>(
        `/api/v1/website/programmes/${programmeSlug}/quote?adults=1`,
      );

    expect(quoted.body.deal?.offPct).toBe(15);
    expect(quoted.body.deal?.endsAt).toBeNull();
  });

  it('TP-58 keeps the seats already sold at the discount when the deal is edited', async () => {
    // The half a replace-the-row version loses. A deal that has sold 18 of its 20 seats must not
    // come back with 20 free because somebody corrected its end date.
    await api.prisma.deal.updateMany({ where: { programmeId }, data: { seatsSold: 18, seatLimit: 20 } });

    await save({
      pricing: noRules(),
      deal: { offPct: 12, endsAt: null, rolling: false, seatLimit: 20, active: true },
      terms: noTerms(),
    });

    const row = await api.prisma.deal.findFirst({
      where: { programmeId },
      select: { seatsSold: true, offPct: true },
    });

    expect(row?.seatsSold).toBe(18);
    expect(Number(row?.offPct)).toBe(12);

    const quoted = await api
      .browser()
      .call<{ deal: { seatsLeft: number | null } | null }>(
        `/api/v1/website/programmes/${programmeSlug}/quote?adults=1`,
      );

    expect(quoted.body.deal?.seatsLeft).toBe(2);
  });

  it('TP-58 switches the deal off without touching the row', async () => {
    await save({ pricing: noRules(), deal: noDeal(), terms: noTerms() });

    const row = await api.prisma.deal.findFirst({
      where: { programmeId },
      select: { active: true, seatsSold: true },
    });

    expect(row?.active).toBe(false);
    expect(row?.seatsSold).toBe(18);

    const quoted = await api
      .browser()
      .call<{ dealOffPct: number }>(`/api/v1/website/programmes/${programmeSlug}/quote?adults=1`);

    expect(quoted.body.dealOffPct).toBe(0);
  });
});

describe('TP-58 criterion 3: the programme overrides the company', () => {
  it('TP-58 quotes the company figure, follows it when it changes, and is overridden by the programme', async () => {
    await save({ pricing: noRules(), deal: noDeal(), terms: noTerms() });

    const askQuote = async (): Promise<{ depositMinor: number; depositPct: number }> => {
      const answer = await api
        .browser()
        .call<{ depositMinor: number; depositPct: number }>(
          `/api/v1/website/programmes/${programmeSlug}/quote?adults=1`,
        );

      expect(answer.status).toBe(200);

      return answer.body;
    };

    // Nothing written: the last resort, which is what an installation that configures nothing gets.
    await api.prisma.setting.deleteMany({
      where: { settingKey: { in: [DEPOSIT_PCT_KEY, BALANCE_DAYS_KEY] } },
    });
    expect((await askQuote()).depositPct).toBe(COMPANY_DEFAULT_TERMS.depositPct);

    // Changed in the Admin — no restart, no deploy, and every programme that follows it moves.
    await api.prisma.setting.create({ data: { settingKey: DEPOSIT_PCT_KEY, value: 45 } });
    expect((await askQuote()).depositPct).toBe(45);
    expect((await askQuote()).depositMinor).toBe(45_000);

    // And a programme with reasons of its own is not moved by it.
    await save({
      pricing: noRules(),
      deal: noDeal(),
      terms: { depositPct: 10, balanceDueDays: 30, reminderDays: 7 },
    });
    expect((await askQuote()).depositPct).toBe(10);
    expect((await askQuote()).depositMinor).toBe(10_000);

    // The read publishes what is stored beside what it would fall back to, which is what lets the
    // form tell an override from a default.
    const read = await planner.call<{
      terms: { depositPct: number | null };
      companyTerms: { depositPct: number };
    }>(`${ADMIN}/${programmeId}/pricing`);

    expect(read.body.terms.depositPct).toBe(10);
    expect(read.body.companyTerms.depositPct).toBe(45);

    // Back to following the company, which is what clearing the field means.
    await save({ pricing: noRules(), deal: noDeal(), terms: noTerms() });
    expect((await askQuote()).depositPct).toBe(45);
  });
});

describe('TP-58: what it refuses, and what it records', () => {
  it.each([
    ['pricing.single.amountMinor', { single: { on: true, amountMinor: 0 } }],
    ['pricing.seasons.0.pct', { seasons: [{ from: '2027-07-01', to: null, pct: 0 }] }],
    ['pricing.tiers.0.pct', { tiers: [{ minPax: 4, pct: 95 }] }],
    ['pricing.vehicle.amountMinor', { vehicle: { on: true, amountMinor: 0, capacity: 4 } }],
    ['pricing.child.pct', { child: { on: true, ageFrom: 2, ageTo: 11, pct: 0 } }],
  ])('TP-58 refuses %s in one shape and writes nothing', async (path, over) => {
    const before = await api.prisma.programme.findUnique({
      where: { id: programmeId },
      select: { version: true },
    });

    const refused = await planner.call<{ code: string; details: { fields: { path: string }[] } }>(
      `${ADMIN}/${programmeId}/pricing`,
      body({ version, pricing: { ...noRules(), ...over }, deal: noDeal(), terms: noTerms() }, 'PUT'),
    );

    expect(refused.status).toBe(422);
    expect(refused.body.code).toBe('VALIDATION_FAILED');
    expect(refused.body.details.fields[0]?.path).toBe(path);

    const after = await api.prisma.programme.findUnique({
      where: { id: programmeId },
      select: { version: true },
    });

    expect(after?.version).toBe(before?.version);
  });

  it('TP-58 refuses a stale version with both versions, and leaves the rules standing', async () => {
    await save({
      pricing: { ...noRules(), seasons: [{ from: '2027-07-01', to: null, pct: 25 }] },
      deal: noDeal(),
      terms: noTerms(),
    });

    const stale = await planner.call<{
      code: string;
      details: { sentVersion: number; currentVersion: number };
    }>(
      `${ADMIN}/${programmeId}/pricing`,
      body({ version: version - 1, pricing: noRules(), deal: noDeal(), terms: noTerms() }, 'PUT'),
    );

    expect(stale.status).toBe(409);
    expect(stale.body.code).toBe('VERSION_CONFLICT');
    expect(stale.body.details).toMatchObject({ sentVersion: version - 1, currentVersion: version });

    // Nothing was deleted, which is why the version is checked before the rows are replaced.
    const rules = await api.prisma.pricingRule.findMany({ where: { programmeId }, select: { kind: true } });
    expect(rules.map((rule) => rule.kind)).toEqual(['season']);
  });

  it('TP-58 refuses a save from a reader and an anonymous caller', async () => {
    const asViewer = await planner.call(`${ADMIN}/${programmeId}/pricing`); // sanity: the planner can read
    expect(asViewer.status).toBe(200);

    const refused = await viewer.call(
      `${ADMIN}/${programmeId}/pricing`,
      body({ version, pricing: noRules(), deal: noDeal(), terms: noTerms() }, 'PUT'),
    );

    expect(refused.status).toBe(403);

    const anonymous = await api
      .browser()
      .call(
        `${ADMIN}/${programmeId}/pricing`,
        body({ version, pricing: noRules(), deal: noDeal(), terms: noTerms() }, 'PUT'),
      );

    expect(anonymous.status).toBe(401);
  });

  it('TP-58 records each save as one audit row with the rules before and after', async () => {
    const at = new Date();

    await save({
      pricing: { ...noRules(), tiers: [{ minPax: 6, pct: 20 }] },
      deal: noDeal(),
      terms: noTerms(),
    });

    const rows = await api.prisma.auditLog.findMany({
      where: { entityId: programmeId, action: 'programme.save-pricing', createdAt: { gte: at } },
      select: { before: true, after: true, actorType: true },
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]?.actorType).toBe('staff');

    const after = rows[0]?.after as { rules: { kind: string; minPax: number | null }[] };
    expect(after.rules).toEqual([{ kind: 'group_tier', pct: 20, minPax: 6, amountMinor: null }]);

    const before = rows[0]?.before as { rules: { kind: string }[] };
    expect(before.rules.map((rule) => rule.kind)).toEqual(['season']);
  });
});

/** A JSON request, as the admin's browser sends one. */
function body(payload: unknown, method: 'POST' | 'PUT' = 'POST'): RequestInit {
  return { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) };
}

/** Saves the whole form and keeps the version in step, because the next save needs it. */
async function save(payload: Record<string, unknown>): Promise<void> {
  const saved = await planner.call<{ version: number }>(
    `${ADMIN}/${programmeId}/pricing`,
    body({ version, ...payload }, 'PUT'),
  );

  expect(saved.status).toBe(200);
  version = saved.body.version;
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
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  await browser.call(VERIFY, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ challengeToken: started.body.challengeToken, code: totpCodeFor(secret) }),
  });

  return browser;
}
