import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

// A value import, not `import type`: `Prisma.DbNull` is a runtime value (SQL NULL, as opposed to
// `Prisma.JsonNull`, which stores the JSON value and reads back the same through Prisma while a
// `WHERE blurb IS NULL` misses it).
import { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { basicsProblem, basicsRefusal } from '../../domain/programme-basics.js';
import { assertProgrammeEditable, type ProgrammeStatus } from '../../domain/programme.js';
import { slugFieldProblem, slugProblem } from '../../domain/slug.js';
import { slugTaken } from './create-programme.command.js';

/**
 * The basics of a programme, as the editor saves them.
 *
 * Every field is sent every time, because this is a form and not a patch: a form that sent only
 * what changed would have to decide what "changed" means against a copy of the row it read
 * minutes ago, which is the same stale read the version is here to refuse.
 *
 * What is **not** here is as deliberate as what is. The itinerary, the photographs and the
 * policy are `TP-56`; the pricing rules, seasons and deals are `TP-58`; the schedule and its
 * seats are `TP-57`; the status is `TP-59`. Each field of the programme belongs to exactly one
 * story, so two screens never save the same column from two different forms.
 */
export interface ProgrammeEdits {
  slug: string;
  type: string;
  title: { en: string; ar: string };
  blurb: { en: string; ar: string } | null;
  highlights: { en: string[]; ar: string[] };
  includes: { en: string[]; ar: string[] };
  excludes: { en: string[]; ar: string[] };
  days: number;
  nights: number;
  basePriceMinor: number;
  depositPct: number;
  balanceDueDays: number;
  reminderDays: number;
  featured: boolean;
  category: 'economy' | 'standard' | 'luxury';
  /** City slugs, in the order they are visited. */
  cities: string[];
}

export interface SavedProgramme {
  /** What the next save has to send back. */
  version: number;
}

/**
 * Saving a programme, without overwriting somebody else's work (`UC-S02`, criterion 2).
 *
 * ## The version is the whole of it
 *
 * `Programme.version` has carried the comment *"Optimistic lock: a save with a stale version is
 * refused"* since `TP-88` and **nothing had ever read it**. A programme is the one row in this
 * product that several people edit at once on purpose — a planner on the itinerary, a content
 * editor on the Arabic, a manager on the price — and the cost of losing a save is somebody's
 * afternoon, found out about days later when the wrong text is on the website.
 *
 * The check and the write are **one statement**: `updateMany` with the version in its `where`.
 * Reading the row, comparing, then writing is right with one request in flight and silently
 * wrong with two — `D13`'s argument for the sessions and `D19`'s for the sign-in counter, a
 * third time. `count === 0` is then read back to tell *no such programme* from *somebody saved
 * first*, which are two different things to tell a person.
 *
 * ## A lock would be the wrong tool, and `TP-99` is why
 *
 * Seats are taken under `SELECT … FOR UPDATE` because the second booker must **wait** and then
 * see the truth: failing them would lose a sale at the moment they wanted it. Here the opposite
 * is right. The second editor's form was filled in against a programme that no longer exists in
 * that shape, so letting them wait and then win is precisely how one person's work disappears.
 * They are stopped, told what the current version is, and given their own text back.
 *
 * ## Every save is in the audit log, with both sides
 *
 * Criterion 3, recorded **inside this transaction** with `before` and `after`. `AuditInterceptor`
 * exists and is deliberately not what does this: it runs outside the handler, so it has the
 * request body and no idea what the row held — and "nothing is overwritten" is a claim only the
 * before-and-after can support. An audit row for a save that rolled back is a log of something
 * that never happened (`D36`).
 */
@Injectable()
export class UpdateProgrammeCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
  ) {}

  async run(
    id: string,
    version: number,
    edits: ProgrammeEdits,
    actor: { id: string; ip?: string | null },
  ): Promise<SavedProgramme> {
    const slug = edits.slug.trim().toLowerCase();
    const slugFault = slugProblem(slug);

    if (slugFault) {
      throw new DomainError(
        'VALIDATION_FAILED',
        'That web address will not work.',
        slugFieldProblem(slugFault),
      );
    }

    const problem = basicsProblem(edits);

    if (problem) throw new DomainError('VALIDATION_FAILED', problem.message, basicsRefusal(problem));

    return this.prisma.$transaction(async (tx) => {
      const before = await tx.programme.findUnique({
        where: { id },
        select: {
          slug: true,
          status: true,
          version: true,
          title: true,
          blurb: true,
          days: true,
          nights: true,
          basePriceMinor: true,
          depositPct: true,
          balanceDueDays: true,
          reminderDays: true,
          featured: true,
          category: true,
          type: { select: { code: true } },
          cities: { select: { city: { select: { slug: true } } }, orderBy: { position: 'asc' } },
        },
      });

      if (!before) throw new DomainError('NOT_FOUND', 'No programme with that id.');

      assertProgrammeEditable(before.status as ProgrammeStatus);

      const type = await tx.programmeType.findUnique({ where: { code: edits.type }, select: { id: true } });

      if (!type) {
        throw new DomainError(
          'VALIDATION_FAILED',
          'That programme type does not exist.',
          fieldProblem('type', 'unknown_type', 'That programme type does not exist.'),
        );
      }

      const cities = await citiesInOrder(tx, edits.cities);

      // One statement: the version is in the `where`, so nothing can slip between the comparison
      // and the write. `version: { increment: 1 }` rather than `version + 1` computed here, for
      // the same reason — the database does the arithmetic on the row it is already holding.
      const saved = await tx.programme
        .updateMany({
          where: { id, version },
          data: {
            slug,
            typeId: type.id,
            title: { en: edits.title.en.trim(), ar: edits.title.ar.trim() },
            blurb: edits.blurb ? { en: edits.blurb.en.trim(), ar: edits.blurb.ar.trim() } : Prisma.DbNull,
            highlights: edits.highlights,
            includes: edits.includes,
            excludes: edits.excludes,
            days: edits.days,
            nights: edits.nights,
            basePriceMinor: edits.basePriceMinor,
            depositPct: edits.depositPct,
            balanceDueDays: edits.balanceDueDays,
            reminderDays: edits.reminderDays,
            featured: edits.featured,
            category: edits.category,
            version: { increment: 1 },
          },
        })
        .catch((error: unknown) => {
          if (isUniqueViolation(error)) throw slugTaken();
          throw error;
        });

      // The row is there — it was read a moment ago in this transaction — so nought rows changed
      // can only mean the version did not match.
      if (saved.count === 0) throw versionConflict(version, before.version);

      // The cities are rewritten rather than diffed: the list is short, the order is part of it,
      // and working out which links to add and which to drop would be more code with more ways to
      // leave the positions wrong. Inside the same transaction, so a save is whole or is nothing.
      await tx.programmeCity.deleteMany({ where: { programmeId: id } });

      if (cities.length > 0) {
        await tx.programmeCity.createMany({
          data: cities.map((city, index) => ({
            programmeId: id,
            cityId: city.id,
            position: index,
            // An even share until somebody says otherwise. `TP-56` is the screen that sets it;
            // a zero here would make a two-city trip read as spending no time anywhere.
            timeSharePct: Math.round(100 / cities.length),
          })),
        });
      }

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: 'programme.update',
        entity: 'programme',
        entityId: id,
        before: {
          slug: before.slug,
          type: before.type.code,
          title: before.title,
          blurb: before.blurb,
          days: before.days,
          nights: before.nights,
          basePriceMinor: before.basePriceMinor,
          depositPct: before.depositPct,
          balanceDueDays: before.balanceDueDays,
          reminderDays: before.reminderDays,
          featured: before.featured,
          category: before.category,
          cities: before.cities.map((link) => link.city.slug),
        },
        after: {
          slug,
          type: edits.type,
          title: edits.title,
          blurb: edits.blurb,
          days: edits.days,
          nights: edits.nights,
          basePriceMinor: edits.basePriceMinor,
          depositPct: edits.depositPct,
          balanceDueDays: edits.balanceDueDays,
          reminderDays: edits.reminderDays,
          featured: edits.featured,
          category: edits.category,
          cities: edits.cities,
        },
        ip: actor.ip ?? null,
      });

      return { version: version + 1 };
    });
  }
}

/**
 * The cities a programme visits, in the order they were sent, refusing one that does not exist.
 *
 * The order is the caller's and not the database's, because it is the order of the trip: Cairo
 * then Luxor then Aswan is a different holiday from the reverse. A `findMany` answers in whatever
 * order it likes, so the list is reordered against what was asked for.
 */
async function citiesInOrder(
  tx: Prisma.TransactionClient,
  slugs: readonly string[],
): Promise<{ id: string; slug: string }[]> {
  if (slugs.length === 0) return [];

  const found = await tx.city.findMany({
    where: { slug: { in: [...slugs] } },
    select: { id: true, slug: true },
  });
  const bySlug = new Map(found.map((city) => [city.slug, city]));
  const missing = slugs.filter((slug) => !bySlug.has(slug));

  if (missing.length > 0) {
    throw new DomainError(
      'VALIDATION_FAILED',
      `No city called "${missing[0] ?? ''}".`,
      fieldProblem('cities', 'unknown_city', `No city called "${missing[0] ?? ''}".`),
    );
  }

  // `!` is sound: every slug is in the map, because `missing` is empty.
  return slugs.map((slug) => bySlug.get(slug) as { id: string; slug: string });
}

/**
 * Somebody saved first.
 *
 * It carries **both** versions, so the page can say how far behind the form is rather than only
 * that it is behind — one save ago is a glance at what changed, six is a reload.
 */
export const versionConflict = (sent: number, current: number): DomainError =>
  new DomainError('VERSION_CONFLICT', 'Somebody else saved this programme while you were editing it.', {
    sentVersion: sent,
    currentVersion: current,
  });

/** As in `create-programme.command.ts`: the code alone, never the constraint name. */
function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}
