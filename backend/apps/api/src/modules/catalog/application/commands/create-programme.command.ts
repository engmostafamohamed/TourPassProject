import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { EnabledCurrenciesQuery } from '../../../settings/index.js';
import { basicsProblem, basicsRefusal } from '../../domain/programme-basics.js';
import { INITIAL_PROGRAMME_STATUS } from '../../domain/programme.js';
import { slugFieldProblem, slugProblem } from '../../domain/slug.js';

/** What the new-programme wizard sends. Everything else takes the schema's own default. */
export interface NewProgramme {
  slug: string;
  /** The type's code — `package`, `route`, `day` — not its id: the editor picks a word. */
  type: string;
  title: { en: string; ar: string };
}

export interface CreatedProgramme {
  id: string;
  slug: string;
  version: number;
}

/**
 * The length a new programme starts at: one day, no nights.
 *
 * `days` and `nights` are the only two columns with no default in the schema, because there is no
 * sensible one — a length is the programme. One day is the smallest thing that is a trip, and the
 * editor sets the real figure on the next screen.
 */
const STARTING_DAYS = 1;
const STARTING_NIGHTS = 0;

/**
 * Starting a programme (`UC-S02`, criterion 1).
 *
 * **It writes the row `draft` and there is no way to ask for anything else.** The status is not a
 * parameter, because the one thing this must never do is put a half-written programme on a public
 * page — and a parameter is something a caller can get wrong. Publishing is `TP-59`, which is a
 * decision with a checklist in front of it (`TP-60`).
 *
 * **Almost nothing is required**, and that is the prototype's own rule rather than a shortcut: a
 * draft needs its English title and nothing more (`programme-basics.ts`). The price, the cities,
 * the itinerary, the Arabic and the photographs arrive over the following days and the following
 * stories (`TP-56`–`TP-58`), from whoever knows them. The schema's defaults are what stand in
 * meanwhile — 20 % deposit, 14 days to the balance, a reminder 3 days before — so a new programme
 * already carries the terms the business actually uses.
 *
 * **The currency is read from settings, not from the request.** `D50` made the enabled currencies
 * a settings row precisely so adding one is a row and not a deploy, and a create screen that
 * offered a currency picker would be the first place a programme could be priced in something
 * nobody sells in. Changing it afterwards is a pricing decision and belongs to `TP-58`.
 */
@Injectable()
export class CreateProgrammeCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
    private readonly currencies: EnabledCurrenciesQuery,
  ) {}

  async run(input: NewProgramme, actor: { id: string; ip?: string | null }): Promise<CreatedProgramme> {
    const slug = input.slug.trim().toLowerCase();
    const slugFault = slugProblem(slug);

    if (slugFault) {
      throw new DomainError(
        'VALIDATION_FAILED',
        'That web address will not work.',
        slugFieldProblem(slugFault),
      );
    }

    // The two cross-field rules cannot fire here — a new programme takes the lengths and the
    // reminder above — so only the title half of `basicsProblem` can. It is asked anyway, through
    // the same function the save uses, so creating and editing cannot come to disagree about what
    // a programme must say about itself.
    const problem = basicsProblem({
      title: input.title,
      days: STARTING_DAYS,
      nights: STARTING_NIGHTS,
      balanceDueDays: 14,
      reminderDays: 3,
    });

    if (problem) throw new DomainError('VALIDATION_FAILED', problem.message, basicsRefusal(problem));

    // Read outside the transaction on purpose: two settings rows, no join, and nothing races
    // them. Holding a transaction open across a read that cannot fail buys nothing.
    const { default: currency } = await this.currencies.run();

    return this.prisma.$transaction(async (tx) => {
      const type = await tx.programmeType.findUnique({ where: { code: input.type }, select: { id: true } });

      if (!type) {
        throw new DomainError(
          'VALIDATION_FAILED',
          'That programme type does not exist.',
          fieldProblem('type', 'unknown_type', 'That programme type does not exist.'),
        );
      }

      // **The unique index is the check**, not a query in front of it — the shape
      // `payment_events.provider_event_id` and `waitlist_entries` already use. Two wizards open
      // on the same name is a real race, and a `findUnique` before the insert answers it wrong
      // about half the time.
      const created = await tx.programme
        .create({
          data: {
            slug,
            typeId: type.id,
            status: INITIAL_PROGRAMME_STATUS,
            title: { en: input.title.en.trim(), ar: input.title.ar.trim() },
            days: STARTING_DAYS,
            nights: STARTING_NIGHTS,
            basePriceMinor: 0,
            currency: currency.code,
          },
          select: { id: true, slug: true, version: true, status: true },
        })
        .catch((error: unknown) => {
          if (isUniqueViolation(error)) throw slugTaken();
          throw error;
        });

      // Inside the transaction, so the log and the row agree or neither exists (`D36`). There is
      // no `before`, which is a fact about a creation rather than a gap.
      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: 'programme.create',
        entity: 'programme',
        entityId: created.id,
        after: { slug: created.slug, status: created.status, title: input.title, type: input.type },
        ip: actor.ip ?? null,
      });

      return { id: created.id, slug: created.slug, version: created.version };
    });
  }
}

/**
 * One refusal for a web address somebody else has.
 *
 * Exported because the save refuses it the same way: an editor renaming a programme onto a slug
 * that is taken is the same mistake as creating one, and being told something different
 * depending on which screen they were on would be this product disagreeing with itself.
 */
export const slugTaken = (): DomainError =>
  new DomainError(
    'SLUG_TAKEN',
    'Another programme already uses that web address.',
    fieldProblem('slug', 'taken', 'Another programme already uses that web address.'),
  );

/**
 * `P2002` is the code whatever the driver is.
 *
 * It deliberately does **not** read which index collided: Prisma 7 reports the database's own
 * constraint name under `meta.driverAdapterError`, not the `meta.target` the old query engine
 * used, and reading the wrong one is how a duplicate email answered 500 for four days
 * (`CLAUDE.md`, 2026-12-15). `programmes` has one unique index besides its primary key, and the
 * key is a uuid7 this process generates, so the code alone says what happened.
 */
function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}
