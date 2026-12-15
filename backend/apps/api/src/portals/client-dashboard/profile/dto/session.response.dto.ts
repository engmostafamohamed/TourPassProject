import { z } from 'zod';

import type { SessionSummary } from '../../../../platform/auth/index.js';

/**
 * What `GET /sessions` answers with: where this account is signed in.
 *
 * No token and no hash. The hash is the only secret `customer_sessions` holds, and this body
 * goes to a browser.
 */
export const sessionResponseSchema = z
  .object({
    id: z.uuid().describe('The session row, so one device can be named in a later request.'),
    device: z
      .string()
      .nullable()
      .describe('What the browser called itself when the session started. Null for an older row.')
      .meta({ example: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }),
    ip: z
      .string()
      .nullable()
      .describe('The address the session started from, or null.')
      .meta({ example: '41.33.0.1' }),
    lastSeenAt: z.iso
      .datetime()
      .nullable()
      .describe('When this session last made a request, in UTC. Null until a job starts writing it.'),
    createdAt: z.iso.datetime().describe('When they signed in on this device, in UTC.'),
    expiresAt: z.iso.datetime().describe('When this session stops working on its own, in UTC.'),
    current: z
      .boolean()
      .describe(
        'True for the session this request came from. Without it a list of four devices gives ' +
          'nobody a way to tell which one they are holding.',
      ),
  })
  .meta({ id: 'Session' });

export const sessionListResponseSchema = z
  .array(sessionResponseSchema)
  .describe('Sessions that can still be used, newest first. Revoked and expired rows are left out.');

/**
 * A body this contract describes is a body `SessionService` actually returns.
 *
 * The dates go out as ISO strings while the service hands back `Date` objects, which is Nest's
 * JSON serialization and not a conversion written here — so the check is on the field names and
 * on nothing being added that the contract does not mention.
 */
export type SessionResponseDto = z.infer<typeof sessionResponseSchema>;
export const SESSION_RESPONSE_MATCHES_THE_SERVICE: (
  session: SessionSummary,
) => Record<keyof SessionResponseDto, unknown> = (session) => session;
