import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import type { Prisma } from '../../../../generated/prisma/client.js';
import { versionConflict } from '../../../../platform/database/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { programmeSnapshot } from '../../domain/programme-snapshot.js';
import { assertProgrammeMove, type ProgrammeStatus } from '../../domain/programme.js';
import { missingForPublish, type ChecklistItem } from '../../domain/publish-checklist.js';

/**
 * What the manager asked for.
 *
 * `when` is the whole of it: null publishes now, a time schedules it for then. There is no
 * `status` field and there deliberately never will be — a caller that could name the status could
 * name `archived`, which is `UC-S09` with a customer to answer for, and could skip the checklist
 * by asking for `draft`. The route says *publish*; the body says *when*.
 */
export interface PublishRequest {
  when: Date | null;
  /** Why, for the history tab. Optional, because most publishes have no story worth telling. */
  reason: string | null;
}

export interface PublishedProgramme {
  status: Extract<ProgrammeStatus, 'published' | 'scheduled'>;
  /** Null once it is live; the time it goes live while it is scheduled. */
  publishAt: Date | null;
  /** What the editor has to send with its next save. */
  version: number;
  /** Which revision this publish wrote, so the history tab can open on it. */
  revisionVersion: number;
}

/**
 * Putting a programme on the website, now or at a time (`UC-S06`).
 *
 * ## One command for both, and not the two the plan had
 *
 * `structure.txt` planned `publish-programme.command.ts` **and** `schedule-publish.command.ts`.
 * They differ by one field and share everything that is hard: the checklist refusal, the version
 * check, the revision, the audit row. Two of them would be two copies of all four — the fault this
 * repository has recorded twelve times — and the second copy is the one that forgets to save a
 * revision. The planned file is marked not built, with the reason on its own line.
 *
 * ## The checklist is asked inside the transaction, and asked again by the job
 *
 * Criterion 1 is *"publishing is blocked and the missing items are listed"*, and `UC-J04`'s is
 * *"given the checklist is no longer complete, then publishing stops"* — the same question, asked
 * by a person and by a job. So the rule is a pure function in the domain and both callers run it;
 * a copy inside the controller would let the job publish what the screen refuses.
 *
 * It is read **inside** the transaction rather than from the screen's own answer, for the same
 * reason `TP-57` reads the seats sold there: the photograph somebody deleted a minute ago is a
 * fact about the row and not about the form.
 *
 * ## Every publish writes a revision, and the schema is what decides who writes it
 *
 * Criterion 4. `ProgrammeRevision.staffId` is **not nullable** and references `Staff`, so a job
 * cannot write one at all — which settles a question that looked open: the revision is written by
 * **the person who asked**, at the moment they ask, scheduling included. That is also the better
 * record. `UC-S08` wants *"who published it and when"*, and the person who decided is the manager
 * who pressed Schedule, not the cron that carried it out at three in the morning.
 *
 * ## Nothing has to be revalidated, and that was measured
 *
 * Criterion 2 says the website shows it *"within a minute (page revalidation)"*. Every fetch in
 * `frontend/apps/website` is `cache: 'no-store'` and `next build` reports every route as dynamic,
 * so the next request already reads the new row. `web-revalidator.ts` and the website's
 * `api/revalidate/route.ts` stay planned and unbuilt, with the measurement on their lines: a key
 * and an endpoint that invalidate nothing are a thing to keep working for no gain (`D73`).
 */
@Injectable()
export class PublishProgrammeCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
  ) {}

  async run(
    id: string,
    version: number,
    request: PublishRequest,
    actor: { id: string; ip?: string | null },
    now: Date = new Date(),
  ): Promise<PublishedProgramme> {
    // A time that has already passed is refused rather than treated as "now". The prototype
    // refuses it too (`schErrPast`), and the reason is that the two are different intentions: a
    // manager who typed last Tuesday has made a mistake, and publishing immediately would hide it.
    if (request.when && request.when.getTime() <= now.getTime()) {
      throw new DomainError(
        'VALIDATION_FAILED',
        'That time has already passed.',
        fieldProblem('publishAt', 'in_the_past', 'Choose a time in the future.'),
      );
    }

    const status = request.when ? 'scheduled' : 'published';

    return this.prisma.$transaction(async (tx) => {
      const before = await tx.programme.findUnique({ where: { id }, select: PUBLISH_SELECT });

      if (!before) throw new DomainError('NOT_FOUND', 'No programme with that id.');

      // Publishing an already-published programme is a **re-publish**: it saves a new revision,
      // which is exactly what a manager does after editing a live page, and re-scheduling is
      // changing the time. The table governs a *change* of status, so the same status is not in
      // it and is allowed here by name — `archived → archived`, which is somebody pressing a
      // button twice, stays refused.
      if (before.status !== status) assertProgrammeMove(before.status as ProgrammeStatus, status);

      const missing = missingForPublish({
        type: before.type.code,
        title: textOf(before.title),
        blurb: before.blurb === null ? null : textOf(before.blurb),
        basePriceMinor: before.basePriceMinor,
        cityCount: before.cities.length,
        itinerary: before.itinerary.map((day) => ({ titleEn: textOf(day.title).en })),
        photoCount: before.media.length,
        hasSchedule: before.schedule !== null,
        meetingPoint: meetingPointOf(before.policy),
      });

      if (missing.length > 0) throw notReady(missing);

      // One statement, with the version in its `where`: nothing can slip between the comparison
      // and the write, which read-then-write cannot promise with two requests in flight (`D65`).
      const saved = await tx.programme.updateMany({
        where: { id, version },
        data: { status, publishAt: request.when, version: { increment: 1 } },
      });

      // The row was read a moment ago in this transaction, so nought rows changed can only mean
      // somebody saved while this form was open.
      if (saved.count === 0) throw versionConflict('programme', version, before.version);

      const revisionVersion = before.version + 1;
      const snapshot = programmeSnapshot(before);

      await tx.programmeRevision.create({
        data: {
          programmeId: id,
          version: revisionVersion,
          // `as` and not a cast of convenience: the column is `Json`, and the snapshot is built to
          // survive `JSON.stringify` — which `programme-snapshot.spec.ts` asserts outright.
          snapshot: snapshot as unknown as Prisma.InputJsonValue,
          staffId: actor.id,
          reason: request.reason,
        },
      });

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: status === 'published' ? 'programme.publish' : 'programme.schedule',
        entity: 'programme',
        entityId: id,
        before: { status: before.status, publishAt: before.publishAt },
        after: { status, publishAt: request.when, revisionVersion, reason: request.reason },
        ip: actor.ip ?? null,
      });

      return { status, publishAt: request.when, version: revisionVersion, revisionVersion };
    });
  }
}

/**
 * The programme and everything the checklist asks about, in one read.
 *
 * It is one named `select` and not two inline ones, because the **same** read feeds the checklist
 * and the snapshot: one of them asking for less than the other is how a revision ends up missing
 * a day. `satisfies` rather than a type annotation, so Prisma still infers the exact shape the
 * read answers with — annotating it as `Prisma.ProgrammeSelect` widens the result to the scalar
 * columns and loses every relation.
 */
const PUBLISH_SELECT = {
  status: true,
  version: true,
  publishAt: true,
  title: true,
  blurb: true,
  highlights: true,
  includes: true,
  excludes: true,
  days: true,
  nights: true,
  basePriceMinor: true,
  currency: true,
  depositPct: true,
  balanceDueDays: true,
  reminderDays: true,
  featured: true,
  category: true,
  policy: true,
  seo: true,
  type: { select: { code: true } },
  cities: { select: { city: { select: { slug: true } } }, orderBy: { position: 'asc' } },
  itinerary: {
    select: {
      dayNo: true,
      title: true,
      body: true,
      place: { select: { slug: true } },
      startTime: true,
      length: true,
      lengthUnit: true,
      whyWorthIt: true,
      thingsToDo: true,
    },
    orderBy: { dayNo: 'asc' },
  },
  media: {
    select: { position: true, caption: true, media: { select: { storageKey: true } } },
    orderBy: { position: 'asc' },
  },
  // Only whether there is one. `TP-57` owns what is in it, and `schedules` is keyed by the
  // programme rather than by an id of its own, so that is the column to ask for.
  schedule: { select: { programmeId: true } },
} satisfies Prisma.ProgrammeSelect;

/**
 * The refusal, carrying the whole list.
 *
 * It is `details.checklist` and **not** `details.fields`, which is `D51` read rather than
 * followed: `fields` is "the only place an error names an input", and these are not inputs of this
 * request — the body holds one field, `when`, and nothing is wrong with it. A form handed these
 * as `fields` would look for controls that are on other tabs and find none. A fact about the
 * failure keeps its own key, as `retryAfterSeconds`, `seatsLeft` and `quoteId` already do.
 */
function notReady(missing: readonly ChecklistItem[]): DomainError {
  const first = missing[0];

  return new DomainError(
    'PROGRAMME_NOT_READY',
    missing.length === 1 && first
      ? first.message
      : `${String(missing.length)} things have to be finished before this can go on the website.`,
    { checklist: missing.map((item) => ({ key: item.key, tab: item.tab, message: item.message })) },
  );
}

/** A `jsonb` translated column as both languages. Absent stays absent (`programme-snapshot.ts`). */
function textOf(value: unknown): { en: string; ar: string } {
  const text = (typeof value === 'object' && value !== null ? value : {}) as { en?: unknown; ar?: unknown };

  return {
    en: typeof text.en === 'string' ? text.en : '',
    ar: typeof text.ar === 'string' ? text.ar : '',
  };
}

/**
 * Where a day trip meets, out of the policy blob.
 *
 * `policy.meeting` is `{ en, ar }` and the English is what the checklist asks for — the Arabic of
 * the whole page is its own item, so asking for both here would report one gap twice.
 */
function meetingPointOf(policy: unknown): string {
  const blob = (typeof policy === 'object' && policy !== null ? policy : {}) as { meeting?: unknown };

  return textOf(blob.meeting).en;
}
