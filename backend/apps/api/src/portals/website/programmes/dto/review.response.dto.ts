import { z } from 'zod';

import type { ProgrammeReviews } from '../../../../modules/reviews/index.js';

/**
 * What `GET /programmes/:slug/reviews` answers with.
 *
 * A review is personal data under Law 151 of 2020, so a public page gets the traveller's first
 * name and nothing else. `writtenAt` is an instant in UTC and not a day: the day is the
 * renderer's answer, because only the renderer knows which time zone it is writing for (D12).
 */
export const reviewsResponseSchema = z
  .object({
    items: z.array(
      z
        .object({
          id: z.uuid(),
          rating: z.int().describe('1 to 5.').meta({ example: 5 }),
          body: z
            .string()
            .nullable()
            .describe('What the traveller wrote. Null for a rating left without words.'),
          reply: z.string().nullable().describe("The company's public answer, when it has given one."),
          featured: z.boolean().describe('Staff have chosen it to show first.'),
          author: z
            .string()
            .describe("The traveller's first name, and nothing more.")
            .meta({ example: 'Sarah' }),
          writtenAt: z.iso
            .datetime()
            .describe('An instant in UTC.')
            .meta({ example: '2026-03-14T09:20:00.000Z' }),
        })
        .meta({ id: 'Review' }),
    ),
    total: z
      .int()
      .describe('How many visible reviews the programme has, which is not how many were returned.'),
    rating: z
      .object({
        average: z
          .number()
          .nullable()
          .describe('Rounded to one decimal, as the prototype shows it. Null means "New", not nought stars.'),
        count: z.int(),
      })
      .describe('The same average the card and the page header show, so the two can never disagree.')
      .meta({ id: 'Rating' }),
  })
  .meta({ id: 'Reviews' });

export type ReviewsResponseDto = z.infer<typeof reviewsResponseSchema>;
export const REVIEWS_RESPONSE_MATCHES_THE_QUERY: (r: ProgrammeReviews) => ReviewsResponseDto = (r) => r;
