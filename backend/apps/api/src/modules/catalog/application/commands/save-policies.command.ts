import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import type { Prisma } from '../../../../generated/prisma/client.js';
import { versionConflict } from '../../../../platform/database/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import {
  policyFieldProblem,
  policyProblem,
  type ProgrammePolicy,
  tidyPolicy,
} from '../../domain/policies.js';
import { assertProgrammeEditable, type ProgrammeStatus } from '../../domain/programme.js';

export interface SavedPolicies {
  version: number;
}

/**
 * What a programme promises, saved as a whole — `UC-S03`, criterion 3.
 *
 * ## This is the screen `booking-terms.ts` has been waiting for
 *
 * `programmes.policy` is read by two shipped, tested rules — `bookingTermsOf` snapshots it onto
 * every booking (`D7`) and `refundOnCancellation` computes a refund from that snapshot (`D59`) —
 * and **no screen has ever written it**. All twelve seeded programmes carry `{}`, so every refund
 * in the product today is the 24-hour default. `booking-terms.ts` even claims *"the admin already
 * enforces these bounds on the way in"*, a sentence that has been describing something that did
 * not exist until now.
 *
 * That is why `domain/policies.ts` keeps the prototype's own key names: a policy stored under any
 * other spelling would type-check, pass its own tests, and silently refund nobody.
 *
 * ## The guide is checked here and not in the domain
 *
 * `policy.guideId` names a `Guide` row, so whether it exists is a question for the database. It
 * is deliberately **not** a foreign key: the policy is one `jsonb` column, and giving the guide
 * its own column would mean a second place a programme's guide is decided, beside
 * `Programme.defaultGuideId`, which already exists and means something else — *who leads a
 * departure by default* rather than *whose face is on the page*.
 */
@Injectable()
export class SavePoliciesCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
  ) {}

  async run(
    id: string,
    version: number,
    policy: ProgrammePolicy,
    actor: { id: string; ip?: string | null },
  ): Promise<SavedPolicies> {
    const fault = policyProblem(policy);

    if (fault) {
      const refusal = policyFieldProblem(fault);
      throw new DomainError('VALIDATION_FAILED', refusal.message, { fields: refusal.fields });
    }

    const tidy = tidyPolicy(policy);

    return this.prisma.$transaction(async (tx) => {
      const before = await tx.programme.findUnique({
        where: { id },
        select: {
          status: true,
          version: true,
          policy: true,
          cities: { select: { city: { select: { slug: true } } } },
        },
      });

      if (!before) throw new DomainError('NOT_FOUND', 'No programme with that id.');

      assertProgrammeEditable(before.status as ProgrammeStatus);

      await assertGuideExists(tx, tidy.guideId);

      // A pickup is written per city, so a pickup for a city the trip does not visit is a row
      // nobody will ever see and a sign that the form and the basics tab disagree. Checked here
      // rather than in the domain, because only the database knows where this trip goes.
      const visits = new Set(before.cities.map((link) => link.city.slug));
      const stray = tidy.pickups.find((pickup) => !visits.has(pickup.citySlug));

      if (stray) {
        const message = `This programme does not visit "${stray.citySlug}".`;
        const index = tidy.pickups.indexOf(stray);

        throw new DomainError('VALIDATION_FAILED', message, {
          fields: [{ path: `pickups.${String(index)}.citySlug`, reason: 'city_not_visited', message }],
        });
      }

      const saved = await tx.programme.updateMany({
        where: { id, version },
        data: { policy: tidy, version: { increment: 1 } },
      });

      if (saved.count === 0) throw versionConflict('programme', version, before.version);

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: 'programme.save-policies',
        entity: 'programme',
        entityId: id,
        before: { policy: before.policy },
        after: { policy: tidy },
        ip: actor.ip ?? null,
      });

      return { version: version + 1 };
    });
  }
}

async function assertGuideExists(tx: Prisma.TransactionClient, guideId: string | null): Promise<void> {
  if (guideId === null) return;

  const guide = await tx.guide.findUnique({ where: { id: guideId }, select: { id: true } });

  if (!guide) {
    throw new DomainError(
      'VALIDATION_FAILED',
      'No guide with that id.',
      fieldProblem('guideId', 'unknown_guide', 'No guide with that id.'),
    );
  }
}
