import { z } from 'zod';

import { programmeVersion } from './upsert-programme.dto.js';

/**
 * Putting a programme on the website — `UC-S06`.
 *
 * **The body names a time and never a status.** A caller that could name the status could ask for
 * `archived`, which is `UC-S09` and has a customer to answer for, or for `draft`, which would
 * withdraw a live page with no record of why — and both would skip the checklist. The route says
 * *publish*; the body says *when*.
 */
export const publishProgrammeBodySchema = z
  .object({
    version: programmeVersion,
    when: z.iso
      .datetime()
      .nullable()
      .describe(
        'When it goes live, as an ISO instant. **Null publishes it now**; a time schedules it and ' +
          '`UC-J04` carries it out. A time that has already passed is refused rather than treated ' +
          'as now: a manager who typed last Tuesday has made a mistake, and publishing straight ' +
          'away would hide it.',
      ),
    reason: z
      .string()
      .trim()
      .max(200)
      .nullable()
      .describe('Why, for the history tab. Most publishes have no story worth telling, so it may be null.'),
  })
  .describe('Publish now, or schedule it for a time.');

export type PublishProgrammeBodyDto = z.infer<typeof publishProgrammeBodySchema>;

export const publishedProgrammeResponseSchema = z
  .object({
    status: z
      .enum(['published', 'scheduled'])
      .describe('`published` once it is live, `scheduled` while it is waiting for its time.'),
    publishAt: z.iso
      .datetime()
      .nullable()
      .describe('The time it goes live while it is scheduled, and null once it is live.'),
    version: programmeVersion.describe('What the editor has to send with its next save.'),
    revisionVersion: z
      .number()
      .int()
      .min(1)
      .describe('The revision this publish wrote, so the history tab can open on it (`UC-S08`).'),
  })
  .meta({ id: 'PublishedProgramme' });

export type PublishedProgrammeResponseDto = z.infer<typeof publishedProgrammeResponseSchema>;
