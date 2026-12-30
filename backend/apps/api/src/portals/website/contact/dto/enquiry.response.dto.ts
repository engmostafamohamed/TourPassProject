import { z } from 'zod';

/**
 * What a visitor gets back for a message they sent.
 *
 * The id and nothing else. There is deliberately no reference number a person could quote: this
 * is not a ticket, nothing can look one up (`UC-G05` is Post-MVP), and a number printed on a
 * confirmation that no screen can find is a promise the product does not keep. The id is here so
 * the page has something to key a retry on and so a support question can be traced in the log.
 */
export const enquiryResponseSchema = z
  .object({
    enquiryId: z.uuid().describe('The stored message, for the log and nothing a visitor reads.'),
  })
  .meta({ id: 'SentEnquiry' });

export type EnquiryResponseDto = z.infer<typeof enquiryResponseSchema>;
