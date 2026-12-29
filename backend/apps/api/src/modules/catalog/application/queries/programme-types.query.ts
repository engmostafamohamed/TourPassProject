import { Injectable } from '@nestjs/common';
import { translatedOf } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';

/**
 * The kinds of programme there are, for the one screen that has to offer them.
 *
 * **It is a read and not a list in the browser, because `programme_types` is a table.** The three
 * codes the seed writes — `package`, `route`, `day` — are rows with a translated name each, and
 * writing them into the editor would be two copies of one list: a fourth kind added to the
 * database could not be offered, and its English and Arabic names would have to be written again
 * in the message catalogue beside the ones already in the row. This repository has recorded what
 * two copies of one rule cost eight times (`seatsFor`, `DEFAULT_CHILD_PCT`, the photo maps,
 * `travellers-text`, `scheduleFrom`, `translatedOf`, `seatsLeft`, `bookLink`).
 *
 * The code is what the save sends, because that is what `programmes.type_id` resolves through and
 * what the website's filters have always used (`?type=day`). The name is for the person reading.
 */
@Injectable()
export class ProgrammeTypesQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(): Promise<ProgrammeTypeOption[]> {
    const rows = await this.prisma.programmeType.findMany({
      select: { code: true, name: true },
      orderBy: { code: 'asc' },
    });

    return rows.map((row) => ({ code: row.code, name: translatedOf(row.name) }));
  }
}

/** One kind of programme, as a form offers it. */
export interface ProgrammeTypeOption {
  /** What the save sends: `package`, `route`, `day`. */
  code: string;
  /** What the person reading chooses by. */
  name: { en: string; ar: string };
}
