/**
 * Loads the prototype's data into an empty database.
 *
 *   pnpm db:seed
 *
 * It reads seed/seed-catalog.json and seed/seed-db.json from the repository root, the same two
 * files the prototype runs on, and writes them through Prisma so every constraint the schema
 * declares is checked on the way in.
 *
 * It clears the tables it fills first, so running it twice leaves the same database.
 * It is development and test data: `CLAUDE.md` forbids real personal data on staging.
 *
 * A standalone script, not part of the API: it is ES modules where the Nest app is CommonJS,
 * so it has its own tsconfig beside it and is excluded from the app's build.
 *
 * The prototype's words are translated in mapping.ts, and every fold is written down there.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { PrismaPg } from '@prisma/adapter-pg';
import { allows, levelName, MODULE_OF, PERMISSION_CATALOG, type Level, type Section } from '@tourpass/shared';

import { PrismaClient } from '../generated/prisma/client.ts';
import {
  addonKind,
  addonUnit,
  bookingChannel,
  bookingPaymentStatus,
  bookingStatus,
  customerStatus,
  guideStatus,
  paymentMethod,
  paymentStatus,
  roleName,
  toDate,
  toInstant,
  toMinor,
  translated,
  voucherKind,
  voucherNotPortable,
  voucherScope,
  voucherScopeProgramme,
} from './mapping.mts';
import { daysFrom, nightsFrom } from './duration.mts';
import { jpegSize } from './jpeg-size.mts';
import { ALT, CITY_PHOTOS, PLACE_PHOTOS, photoKey, slugOf } from './photos.mts';
import { CONTENT_COPY } from './content-copy.mts';
import { CONTENT_PAGES, LEGAL_PAGES } from '../modules/cms/domain/page.ts';
// The same client the API serves the URLs with, so the key it writes and the key it reads
// cannot drift. It carries no decorator for exactly this reason (`s3.client.ts`).
import { StorageClient } from '../platform/storage/s3.client.ts';
import { storageSettings } from '../platform/storage/storage.settings.ts';
import {
  BALANCE_DAYS_KEY,
  CONTACT_ADDRESS_KEY,
  CONTACT_EMAIL_KEY,
  CONTACT_PHONE_KEY,
  CONTACT_WHATSAPP_KEY,
  CURRENCIES_KEY,
  DEFAULT_CURRENCY_KEY,
  DEPOSIT_PCT_KEY,
  REMINDER_DAYS_KEY,
} from '../modules/settings/domain/setting-keys.ts';
import { US_DOLLAR } from '../modules/settings/domain/currency.ts';
import { COMPANY_DEFAULT_TERMS } from '../modules/settings/domain/payment-terms.ts';
// The same functions the API uses to decide which dates exist, so the seed cannot drift from
// what the site then shows (TP-35).
import { FALLBACK_MAX_PAX } from '../modules/availability/domain/group-size.ts';
import { scheduleFrom, scheduledDates, startOfUtcDay } from '../modules/availability/domain/schedule.ts';
import type { Catalog, Db, ProtoProgramme } from './prototype.mts';

// Node does not load .env on its own, and neither does Prisma 7. Same two files, same order
// and same reason as prisma.config.ts: in Docker and in CI the variables are already set.
for (const file of ['../../.env', '.env']) if (existsSync(file)) process.loadEnvFile(file);

const HERE = dirname(fileURLToPath(import.meta.url));
const SEED_DIR = join(HERE, '..', '..', '..', '..', '..', 'seed');

const read = <T,>(file: string): T => JSON.parse(readFileSync(join(SEED_DIR, file), 'utf8')) as T;

/** A whole number from the prototype's settings, or ours where it has none or something odd. */
const whole = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : fallback;

const catalog = read<Catalog>('seed-catalog.json');
const db = read<Db>('seed-db.json');

/** Prisma 7 talks to the database through a driver adapter; there is no engine to fall back on. */
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set. Copy backend/.env.example to backend/.env.');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

/** USD is the only currency enabled at launch (D26); the prototype priced in it too. */
const CURRENCY = 'USD';

/**
 * No hash can ever match this, so a seeded account exists but cannot be signed into until its
 * owner sets a password through the reset flow. The prototype's own passwords are demo values
 * (`tourpass` + phone digits) and CLAUDE.md forbids porting them.
 */
const NO_PASSWORD = '!';

async function clear(): Promise<void> {
  // Children first, so no foreign key is ever left pointing at nothing.
  await prisma.$transaction([
    prisma.review.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.bookingAddon.deleteMany(),
    prisma.bookingTraveller.deleteMany(),
    // Before the bookings they are for. An invoice deliberately does *not* cascade from its
    // booking — a numbered document outlives what it was for (`D56`) — so without these two the
    // whole reset fails on `invoices_booking_id_fkey` the moment a dev database has ever
    // confirmed a payment, which since `TP-371` is every one of them. Credit notes go in the
    // same statement as the invoices they correct, which PostgreSQL checks at the end of it.
    // `invoice_counters` is left alone on purpose: a number that has been on a document is
    // never reissued, so the series goes on where it stopped.
    prisma.invoiceLine.deleteMany(),
    prisma.invoice.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.waitlistEntry.deleteMany(),
    // Before the programmes they may name. The foreign key is `SET NULL`, so a reset would
    // succeed without this — and leave every walk-through enquiry behind, pointing at nothing.
    // `CLAUDE.md`'s own advice is to clean a demo up with `pnpm db:seed`, and an enquiry is the
    // kind of row a demo leaves. The prototype's ten threads are **not** seeded in their place:
    // they are its admin inbox, which is `UC-G05` and Post-MVP (`D71`), so there is nothing here
    // for them to be.
    prisma.enquiry.deleteMany(),
    prisma.departure.deleteMany(),
    prisma.blackoutPeriod.deleteMany(),
    prisma.schedule.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.voucher.deleteMany(),
    prisma.deal.deleteMany(),
    prisma.programmeAddon.deleteMany(),
    prisma.addon.deleteMany(),
    prisma.programmeDay.deleteMany(),
    prisma.programmeCity.deleteMany(),
    prisma.programme.deleteMany(),
    prisma.guide.deleteMany(),
    prisma.place.deleteMany(),
    prisma.city.deleteMany(),
    // After the two tables that point at one. The foreign keys are `ON DELETE SET NULL`, so the
    // order is not strictly forced — but a row deleted before its referrers is a row whose
    // referrers were silently blanked, which is not what "children first" means.
    prisma.mediaAsset.deleteMany(),
    prisma.programmeType.deleteMany(),
    prisma.staff.deleteMany(),
    prisma.rolePermission.deleteMany(),
    prisma.role.deleteMany(),
    prisma.permission.deleteMany(),
    prisma.setting.deleteMany(),
    prisma.cmsText.deleteMany(),
    prisma.page.deleteMany(),
  ]);
}

/**
 * The content pages and their words: `pages` and `cms_texts`, which have held nothing since
 * `TP-88` created them.
 *
 * The copy is `content-copy.mts`, lifted from `design/tour-strings.js` and kept equal to it by
 * `content-copy.spec.mts`. Every page it has copy for is written `published`; the four legal
 * pages are written **`draft` with no text at all**, because the prototype publishes none and a
 * privacy policy is not a thing to write from a design file. A draft answers 404, so the four
 * are rows waiting for their words rather than pages saying nothing (`UC-W06` criterion 3).
 *
 * `sections` is each page's own order out of `CONTENT_PAGES`. Staff reorder or hide a block from
 * there, which is `site-layout.js`'s `order` and `hide` in a column.
 */
async function seedContentPages(): Promise<{ pages: number; texts: number; drafts: number }> {
  const withCopy = new Set(CONTENT_COPY.map(([key]) => key.split('.')[0]));

  await prisma.page.createMany({
    data: Object.entries(CONTENT_PAGES).map(([slug, sections]) => ({
      slug,
      sections,
      status: withCopy.has(slug) ? ('published' as const) : ('draft' as const),
    })),
  });

  await prisma.cmsText.createMany({
    data: CONTENT_COPY.flatMap(([key, en, ar]) => [
      { textKey: key, locale: 'en', surface: 'website' as const, value: en },
      { textKey: key, locale: 'ar', surface: 'website' as const, value: ar },
    ]),
  });

  return {
    pages: withCopy.size,
    texts: CONTENT_COPY.length * 2,
    drafts: LEGAL_PAGES.length,
  };
}

/**
 * Puts the prototype's photographs in the bucket and hangs one on each city and place.
 *
 * `design/photos/` holds fifteen, cut from the original design so the prototype works where
 * outside images are blocked; `CITY_PHOTOS` and `PLACE_PHOTOS` say which belongs where, and
 * `photos.spec.mts` keeps our copy of those two maps equal to the prototype's.
 *
 * **Skipped, loudly, when no bucket is configured.** A clone with no MinIO running still gets a
 * full database; the cities simply have no photograph and the pages render the tint they wore
 * before this existed. Failing the whole seed over a photograph would be the wrong trade.
 *
 * Only the 1000-pixel copies are stored. `design/photos/s/` holds a 480-pixel twin of each,
 * which the prototype needs because it has no server to resize anything; we do, and the column
 * for a second size does not exist. Resizing on upload is `sharp`'s job (`D29`) in the admin
 * upload path, which nothing has built.
 */
async function seedPhotographs(cityIds: Map<string, string>): Promise<void> {
  const storage = new StorageClient(storageSettings(process.env));
  if (!storage.configured) {
    console.log(
      'No STORAGE_BUCKET is configured, so no photographs were stored. ' +
        'Cities and places are seeded without one; see backend/.env.example.',
    );
    return;
  }

  const photoDir = join(SEED_DIR, '..', 'design', 'photos');

  // One row per file, keyed by slug, so the Citadel photograph is stored once and worn by both
  // the city of Cairo and the place `citadel`.
  const assetIds = new Map<string, string>();
  for (const [slug, alt] of Object.entries(ALT)) {
    const body = readFileSync(join(photoDir, `${slug}.jpg`));
    const { width, height } = jpegSize(body);
    const key = photoKey(slug);

    await storage.put({ key, body, contentType: 'image/jpeg' });

    const row = await prisma.mediaAsset.create({
      data: {
        storageKey: key,
        mime: 'image/jpeg',
        bytes: body.byteLength,
        // Measured from the file, so a page can reserve the space and nothing jumps.
        width,
        height,
        alt,
        // A catalogue photograph is served straight from the bucket. `private` is the column's
        // default, and it is the right default for a passport scan (`D21`), not for this.
        visibility: 'public',
      },
    });
    assetIds.set(slug, row.id);
  }

  // `undefined` where the prototype names a file it never bundled — Hurghada, Marsa Alam and
  // the White Desert. Those rows keep a null photo, which is what the pages already handle.
  for (const [cityId, file] of Object.entries(CITY_PHOTOS)) {
    const id = cityIds.get(cityId);
    const photoId = assetIds.get(slugOf(file));
    if (id && photoId) await prisma.city.update({ where: { id }, data: { photoId } });
  }

  for (const [placeSlug, file] of Object.entries(PLACE_PHOTOS)) {
    const photoId = assetIds.get(slugOf(file));
    if (photoId) {
      await prisma.place.updateMany({ where: { slug: placeSlug }, data: { photoId } });
    }
  }

  console.log(`Stored ${String(assetIds.size)} photographs in the bucket.`);
}

async function main(): Promise<void> {
  console.log('Seeding from', SEED_DIR);
  await clear();

  // ---- catalogue -------------------------------------------------------------
  const typeIds = new Map<string, string>();
  for (const type of catalog.types) {
    const row = await prisma.programmeType.create({
      data: { code: type.id, name: translated(type.en, type.ar) },
    });
    typeIds.set(type.id, row.id);
  }

  const cityIds = new Map<string, string>();
  for (const city of catalog.cities) {
    const row = await prisma.city.create({
      data: { slug: city.id, name: translated(city.en, city.ar) },
    });
    cityIds.set(city.id, row.id);
  }

  for (const place of catalog.places) {
    const cityId = cityIds.get(place.city);
    if (!cityId) continue;
    // Everything the card shows, not only the name. `body` is one jsonb column holding the
    // three translated texts, which is what the schema's comment on it says; writing only the
    // name left all thirteen places blank on the page while the row count still looked right.
    await prisma.place.create({
      data: {
        cityId,
        slug: place.id,
        name: translated(place.en?.name, place.ar?.name),
        body: {
          kicker: translated(place.en?.kicker, place.ar?.kicker),
          body: translated(place.en?.body, place.ar?.body),
          tip: translated(place.en?.tip, place.ar?.tip),
        },
        // `open` is when the gate is open; `hours` is how long to allow. Two questions.
        openingHours: place.open ?? null,
        visitLength: place.hours ?? null,
      },
    });
  }

  await seedPhotographs(cityIds);

  const content = await seedContentPages();

  const guideIds: string[] = [];
  for (const guide of db.guides ?? []) {
    const row = await prisma.guide.create({
      data: {
        name: guide.name,
        languages: guide.langs ?? [],
        baseCityId: cityIds.get(guide.base ?? '') ?? null,
        rating: guide.rating === undefined ? null : String(guide.rating),
        status: guideStatus(guide.status),
      },
    });
    guideIds.push(row.id);
  }

  /**
   * One programme table, as the Done-when asks: the catalogue holds the content, `meta` holds
   * the overrides an operator made, and `extra` holds programmes added after the catalogue
   * shipped. The override is applied on top, so a later edit wins over the shipped entry.
   */
  const programmeSource: ProtoProgramme[] = [...catalog.programs, ...(db.extra ?? [])];
  const programmeIds = new Map<string, string>();
  /** Which schedule defaults a programme takes: the prototype keys them off the type. */
  const typeOfProgramme = new Map<string, string>();

  for (const [index, source] of programmeSource.entries()) {
    const programme = { ...source, ...(db.meta?.[source.id] ?? {}) };
    const en = programme.en ?? {};
    const ar = programme.ar ?? {};

    const days = daysFrom(en.dur);
    const typeId = typeIds.get(programme.type);
    if (!typeId) throw new Error(`Programme ${source.id} has an unknown type "${programme.type}"`);

    const row = await prisma.programme.create({
      data: {
        slug: source.id,
        typeId,
        defaultGuideId: guideIds[index % Math.max(guideIds.length, 1)] ?? null,
        status: 'published',
        title: translated(en.title, ar.title),
        blurb: translated(en.blurb, ar.blurb),
        highlights: en.highlights ?? [],
        includes: en.includes ?? [],
        days,
        nights: nightsFrom(days),
        basePriceMinor: toMinor(programme.price),
        currency: CURRENCY,
        featured: Boolean(programme.featured),
      },
    });
    programmeIds.set(source.id, row.id);
    typeOfProgramme.set(source.id, programme.type);

    const cities = programme.cities ?? [];
    const share = cities.length > 0 ? Math.floor(100 / cities.length) : 0;
    for (const [position, citySlug] of cities.entries()) {
      const cityId = cityIds.get(citySlug);
      if (!cityId) continue;
      await prisma.programmeCity.create({
        data: {
          programmeId: row.id,
          cityId,
          position,
          // The remainder goes to the first city, so the shares always total 100.
          timeSharePct: position === 0 ? 100 - share * (cities.length - 1) : share,
        },
      });
    }

    const plan = en.plan ?? [];
    const planAr = ar.plan ?? [];
    for (const [dayIndex, day] of plan.entries()) {
      await prisma.programmeDay.create({
        data: {
          programmeId: row.id,
          dayNo: dayIndex + 1,
          title: translated(day.t, planAr[dayIndex]?.t),
          body: translated(day.b, planAr[dayIndex]?.b),
        },
      });
    }
  }

  // ---- add-ons ---------------------------------------------------------------
  for (const addon of db.addons) {
    const row = await prisma.addon.create({
      data: {
        code: addon.id,
        kind: addonKind(addon.kind),
        groupName: addon.group ?? null,
        name: translated(addon.en, addon.ar),
        description: translated(addon.dEn, addon.dAr),
        unit: addonUnit(addon.unit),
        priceMinor: toMinor(addon.price),
        costMinor: toMinor(addon.cost),
        stars: addon.stars ?? null,
        allCities: Boolean(addon.all),
        active: addon.active !== false,
      },
    });

    // Which cities an add-on is sold in. `allCities` means every city, and the schema's own
    // comment says `AddonCity` then stays empty — so the rows are only written for the rest.
    if (!addon.all) {
      for (const citySlug of addon.cities ?? []) {
        const cityId = cityIds.get(citySlug);
        if (cityId) await prisma.addonCity.create({ data: { addonId: row.id, cityId } });
      }
    }

    // The nights an event add-on is sold for, each with its own seats. Kept exactly as the
    // prototype has them, stale dates included: the seed is a copy of the prototype's database,
    // not a fresher version of it, and a test that needs a future night builds one.
    for (const event of addon.events ?? []) {
      await prisma.addonEvent.create({
        data: {
          addonId: row.id,
          eventDate: new Date(`${event.d}T00:00:00.000Z`),
          seats: event.seats,
          seatsSold: event.sold ?? 0,
        },
      });
    }

    for (const slug of addon.progs ?? []) {
      const programmeId = programmeIds.get(slug);
      if (programmeId) {
        await prisma.programmeAddon.create({
          data: {
            programmeId,
            addonId: row.id,
            selectedByDefault: Boolean(addon.dflt),
            locked: Boolean(addon.lock),
          },
        });
      }
    }
  }

  // ---- settings: what staff can change without a deploy -----------------------

  /**
   * The launch state, written as rows rather than left absent.
   *
   * `D26` enables the US dollar and nothing else, so `money.currencies` holds one entry and the
   * website shows no currency switch. **Adding a second is this one row**, which is what
   * `UC-W07`'s third acceptance criterion asks for in those words: no code change and no deploy.
   *
   * The prototype's own settings are the source: `defCur: 'usd'`, with `usdEgp` and `usdEur`
   * held as separate rows beside a `currencies` array for anything the team added. One list is
   * simpler and says the same thing. The rates it ships with (48.6 and 0.92) are **not** seeded:
   * a rate written in October 2026 is wrong by the time anybody reads it, and a currency nobody
   * has enabled has no business carrying a stale one.
   *
   * `settings.langs` is not ported at all. It names Spanish, German and French, which are the
   * *overlay* languages the Admin writes over the English (`cms.prisma`, keyed
   * `[textKey, locale]`) — a different feature from the two languages every text is authored in.
   */
  /**
   * How to reach the business, which the contact page prints and the contact form delivers to
   * (`UC-W08`). These four are the prototype's own, out of `seed-db.json`'s `settings`.
   *
   * **`contact.enquiryTo` is deliberately not written.** `ContactDetailsQuery` falls back to
   * `contact.email` when it is absent, so leaving it out is the business saying "the address we
   * publish is the address that reads the form" — which is true of most of them, and writing a
   * second row with the same value would be a second thing to keep in step.
   */
  const contact = db.settings ?? {};

  await prisma.setting.createMany({
    data: [
      { settingKey: CURRENCIES_KEY, value: [] },
      { settingKey: DEFAULT_CURRENCY_KEY, value: US_DOLLAR.code },
      { settingKey: CONTACT_EMAIL_KEY, value: contact.email ?? '' },
      { settingKey: CONTACT_PHONE_KEY, value: contact.phone ?? '' },
      { settingKey: CONTACT_ADDRESS_KEY, value: contact.address ?? '' },
      { settingKey: CONTACT_WHATSAPP_KEY, value: contact.whatsapp ?? '' },
      // What every programme follows unless it sets its own (`D72`). The prototype keeps the
      // deposit in its settings and reads 20 when it is unset; the balance window is its own
      // `settings.balanceDays`, which `pxPricing` never read — `D43` ruling 2 settled on 14.
      { settingKey: DEPOSIT_PCT_KEY, value: whole(contact.depositPct, COMPANY_DEFAULT_TERMS.depositPct) },
      {
        settingKey: BALANCE_DAYS_KEY,
        value: whole(contact.balanceDays, COMPANY_DEFAULT_TERMS.balanceDueDays),
      },
      { settingKey: REMINDER_DAYS_KEY, value: whole(contact.remindDays, COMPANY_DEFAULT_TERMS.reminderDays) },
    ],
  });
  console.log('  settings: the dollar only, so the website shows no currency switch');
  console.log(
    `  company terms: ${String(whole(contact.depositPct, COMPANY_DEFAULT_TERMS.depositPct))}% deposit, ` +
      `balance ${String(whole(contact.balanceDays, COMPANY_DEFAULT_TERMS.balanceDueDays))} days before — ` +
      'every programme follows them, because the prototype sets none of its own',
  );
  console.log(`  contact: ${contact.email ?? '(no address)'} — which is also where the form delivers`);

  // ---- staff, their roles, and what each role may do --------------------------

  /**
   * The catalogue first: every permission the product has, collected from the modules that
   * own them. The matrix below grants them by level, so they have to exist before it runs.
   */
  for (const permission of PERMISSION_CATALOG) {
    await prisma.permission.create({
      data: { code: permission.code, module: MODULE_OF.get(permission.code) ?? permission.section },
    });
  }

  const roleIds = new Map<string, string>();
  for (const role of db.roles) {
    const row = await prisma.role.create({
      data: {
        code: role.id,
        name: roleName(role.id),
        canExport: Boolean(role.export),
        canSeeContacts: Boolean(role.contacts),
        system: Boolean(role.lock),
      },
    });
    roleIds.set(role.id, row.id);

    /**
     * The prototype grants a level per section; the API checks a named action (D37). So a
     * role is granted every permission whose section it reaches at or above the needed level.
     * `support` holds `bookings: 1`, so it gets `bookings.view` and not `bookings.edit`.
     */
    const levels = (role.perms ?? {}) as Partial<Record<Section, Level>>;
    for (const permission of PERMISSION_CATALOG) {
      if (!allows(levels, permission)) continue;
      await prisma.rolePermission.create({
        data: { roleId: row.id, permissionCode: permission.code, level: levelName(permission.level) },
      });
    }
  }

  for (const member of db.staff) {
    const roleId = roleIds.get(member.role);
    if (!roleId) throw new Error(`Staff ${member.email} has an unknown role "${member.role}"`);
    await prisma.staff.create({
      data: {
        email: member.email,
        name: member.name,
        passwordHash: NO_PASSWORD,
        roleId,
        status: member.status === 'off' ? 'disabled' : 'active',
        lastLoginAt: toInstant(member.lastAt),
      },
    });
  }

  // ---- customers --------------------------------------------------------------
  const customerIds = new Map<string, string>();
  for (const customer of db.customers) {
    const row = await prisma.customer.create({
      data: {
        email: customer.email,
        phone: customer.phone ?? null,
        passwordHash: NO_PASSWORD,
        firstName: customer.first ?? customer.name ?? '',
        lastName: customer.last ?? '',
        locale: customer.lang ?? 'en',
        status: customerStatus(customer.status ?? 'active'),
        lastSeenAt: toInstant(customer.lastSeen),
        createdAt: toInstant(customer.joined) ?? new Date(),
      },
    });
    customerIds.set(customer.id, row.id);
  }

  // ---- bookings ----------------------------------------------------------------
  const bookingIds = new Map<string, string>();
  for (const booking of db.bookings) {
    const customerId = customerIds.get(booking.customer);
    const programmeId = programmeIds.get(booking.program);
    if (!customerId || !programmeId) {
      throw new Error(`Booking ${booking.ref} points at a customer or programme that is not here`);
    }

    const totalMinor = toMinor(booking.totalUsd);
    const row = await prisma.booking.create({
      data: {
        ref: booking.ref,
        customerId,
        programmeId,
        startDate: toDate(booking.start) ?? new Date(),
        endDate: toDate(booking.end) ?? new Date(),
        adults: booking.pax ?? 1,
        status: bookingStatus(booking.status, Boolean(booking.held)),
        paymentStatus: bookingPaymentStatus(booking.pay),
        totalMinor,
        paidMinor: toMinor(booking.paidUsd),
        currency: CURRENCY,
        // What the price was when the traveller agreed to it, and the rules that applied.
        priceSnapshot: { totalMinor, currency: CURRENCY, dealOffPct: booking.dealOff ?? 0 },
        policySnapshot: { source: 'prototype', seeded: true },
        channel: bookingChannel(booking.source),
        heldUntil: booking.held === true ? toInstant(booking.heldAt) : null,
        createdAt: toInstant(booking.created) ?? new Date(),
      },
    });
    bookingIds.set(booking.ref, row.id);

    for (const traveller of booking.travellers ?? []) {
      await prisma.bookingTraveller.create({
        data: {
          bookingId: row.id,
          fullName: traveller.name ?? 'Traveller',
          // The prototype records no age; every named traveller on it is an adult.
          ageGroup: 'adult',
        },
      });
    }
  }

  // ---- what hangs off a booking --------------------------------------------------
  for (const review of db.reviews ?? []) {
    const bookingId = bookingIds.get(review.booking);
    const programmeId = programmeIds.get(review.program);
    const customerId = customerIds.get(review.customer);
    if (!bookingId || !programmeId || !customerId) continue;
    await prisma.review.create({
      data: {
        bookingId,
        programmeId,
        customerId,
        rating: review.rating ?? 5,
        body: review.text ?? null,
        reply: review.reply ?? null,
        hidden: Boolean(review.hidden),
        featured: Boolean(review.featured),
        likes: review.likes ?? 0,
        createdAt: toInstant(review.at) ?? new Date(),
      },
    });
  }

  for (const tx of db.txs ?? []) {
    const bookingId = bookingIds.get(tx.booking ?? '');
    const customerId = customerIds.get(tx.customer ?? '');
    // A wallet top-up belongs to no booking, and a Payment row requires one.
    if (!bookingId || !customerId || tx.kind === 'topup') continue;
    await prisma.payment.create({
      data: {
        bookingId,
        customerId,
        kind: tx.kind === 'refund' ? 'refund' : 'full',
        method: paymentMethod(tx.method),
        status: paymentStatus(tx.status),
        amountMinor: toMinor(tx.usd),
        currency: CURRENCY,
        createdAt: toInstant(tx.at) ?? new Date(),
      },
    });
  }

  // ---- schedules and the departures they produce -----------------------------------
  /**
   * The prototype computes departures on every page load and never stores them, which is why
   * two people can book its last seat at once. We store a row per date, so `TP-6` has
   * something to lock (CLAUDE.md).
   *
   * No programme in the prototype configures a schedule, so every one of them takes the
   * defaults from `pxSched`: a day trip runs daily with a 12-hour cut-off over 60 days, and
   * everything else weekly on Saturday with 48 hours over 180.
   *
   * **Those numbers are `scheduleFrom`'s, not this file's.** They were written out here by hand
   * until `TP-97`, which made three copies of them — this one, the object literal in
   * `ListDeparturesQuery`, and `availability.prisma`'s column defaults, which agreed with
   * neither. Asking the domain is also what makes the seed's rows *the same rows the API reads*:
   * a seed that invents its own schedule is a seed that tests nothing.
   */
  const departuresByKey = new Map<string, string>();
  let departureCount = 0;

  for (const [slug, programmeId] of programmeIds) {
    const isDayTrip = typeOfProgramme.get(slug) === 'day';

    const schedule = scheduleFrom(null, isDayTrip ? 'day' : 'package');

    await prisma.schedule.create({
      data: {
        programmeId,
        mode: schedule.mode,
        weekdays: schedule.weekdays,
        seatsPerDeparture: schedule.seatsPerDeparture,
        cutoffHours: schedule.cutoffHours,
        horizonDays: schedule.horizonDays,
        // Written out although both are now the column defaults: a seeded row should say what it
        // is, not depend on a default agreeing with the prototype at the moment it was inserted.
        minPax: 1,
        maxPax: FALLBACK_MAX_PAX,
      },
    });

    for (const date of scheduledDates(schedule, [], new Date())) {
      const row = await prisma.departure.create({
        data: { programmeId, startDate: date, seats: schedule.seatsPerDeparture },
      });
      departuresByKey.set(`${programmeId}|${date.toISOString().slice(0, 10)}`, row.id);
      departureCount += 1;
    }
  }

  /**
   * Point the bookings that fall on a generated date at their departure, and count their
   * travellers as seats sold — otherwise every departure reads 16 of 16 free, which is not
   * what this data says.
   *
   * Bookings before today keep no departure: their dates are behind the horizon, and
   * inventing past departures to satisfy a column would be inventing history.
   */
  let linkedBookings = 0;
  for (const booking of await prisma.booking.findMany({
    where: { startDate: { gte: startOfUtcDay(new Date()) }, status: { not: 'cancelled' } },
    select: { id: true, programmeId: true, startDate: true, _count: { select: { travellers: true } } },
  })) {
    const key = `${booking.programmeId}|${booking.startDate.toISOString().slice(0, 10)}`;
    const departureId = departuresByKey.get(key);
    if (!departureId) continue;

    await prisma.booking.update({ where: { id: booking.id }, data: { departureId } });
    await prisma.departure.update({
      where: { id: departureId },
      data: { seatsSold: { increment: booking._count.travellers } },
    });
    linkedBookings += 1;
  }

  console.log(`  ${String(departureCount)} departures, ${String(linkedBookings)} bookings linked`);

  // ---- promotions ------------------------------------------------------------------
  for (const deal of db.deals ?? []) {
    const programmeId = programmeIds.get(deal.id);
    if (!programmeId) continue;
    await prisma.deal.create({
      data: {
        programmeId,
        offPct: String(deal.off ?? 0),
        rolling: Boolean(deal.rolling),
        // `deal.seats` is how many seats are **left** at the discount, which is what the
        // prototype's badge counts down. The schema holds a cap and a tally instead, so a
        // freshly seeded deal is capped at that many and has sold none — which reads back as
        // the same number left. `deal.sold` is not read: it is demo filler (`6 + i * 3` in
        // `admin-data.js`) and exceeds `seats` on four of the five, so storing it as the tally
        // made every seeded deal look sold out.
        seatLimit: deal.seats ?? null,
        seatsSold: 0,
        active: deal.active !== false,
        endsAt: toInstant(deal.endsAt),
      },
    });
  }

  // Vouchers. Three of the prototype's eight cannot be stored at all and are reported rather
  // than folded onto something the schema does hold -- see `voucherNotPortable` (`TP-46`, `D52`).
  const vouchersSkipped: string[] = [];

  for (const voucher of db.vouchers ?? []) {
    const notPortable = voucherNotPortable(voucher);
    if (notPortable) {
      vouchersSkipped.push(`${voucher.code} (${notPortable})`);
      continue;
    }

    const kind = voucherKind(voucher.kind);
    const scopeProgramme = voucherScopeProgramme(voucher.scope);

    await prisma.voucher.create({
      data: {
        code: voucher.code,
        kind,
        scope: voucherScope(voucher.scope),
        // A percentage stays a percentage; an amount off becomes minor units like all money.
        value: kind === 'percent' ? (voucher.value ?? 0) : toMinor(voucher.value),
        // Which programme the scope means. `cruise` is both a segment name in the prototype and
        // a programme id, so the two line up exactly.
        programmeId: scopeProgramme ? (programmeIds.get(scopeProgramme) ?? null) : null,
        // `limit: 0` is the prototype's "no limit" (`!v.limit`), not "no uses allowed". Stored as
        // 0 it read as used up the moment anything compared it with `used`, which is 214 on
        // `TP-WELCOME10`.
        usageLimit: voucher.limit ? voucher.limit : null,
        usedCount: voucher.used ?? 0,
        active: voucher.active !== false,
        // The prototype keeps the calendar day it stops working, as "2026-12-31". It was read
        // through `toInstant`, which takes a number, so every expiry stored as null.
        expiresOn: toDate(voucher.expires),
      },
    });
  }

  // ---- the counts the Done-when asks for ---------------------------------------------
  const counts = {
    programmes: await prisma.programme.count(),
    bookings: await prisma.booking.count(),
    customers: await prisma.customer.count(),
    addons: await prisma.addon.count(),
  };
  const expected = { programmes: 12, bookings: 73, customers: 25, addons: 116 };

  console.table(counts);
  const wrong = Object.entries(expected).filter(
    ([name, want]) => counts[name as keyof typeof counts] !== want,
  );
  if (wrong.length > 0) {
    throw new Error(
      `The prototype's counts are not met: ${wrong
        .map(([name, want]) => `${name} ${counts[name as keyof typeof counts]} of ${want}`)
        .join(', ')}`,
    );
  }
  // Said out loud, every run. A row the product cannot hold is a fact about the product, and
  // the previous version of this hid three of them by rewriting what they meant (`TP-46`).
  if (vouchersSkipped.length > 0) {
    console.log(
      `Vouchers stored: ${await prisma.voucher.count()}. Not portable, so not stored: ` +
        vouchersSkipped.join('; '),
    );
  }

  console.log(
    `Content pages: ${content.pages} published with ${content.texts} texts, ` +
      `${content.drafts} drafts with none — the legal pages, whose words are not ours to write.`,
  );

  console.log('Seeded. Every count matches the prototype.');
}

try {
  await main();
} catch (error: unknown) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
