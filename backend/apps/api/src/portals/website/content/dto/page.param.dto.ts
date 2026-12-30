import { z } from 'zod';

import { CONTENT_PAGE_SLUGS } from '../../../../modules/cms/index.js';

/**
 * Which content page a visitor asked for.
 *
 * An enum rather than a free string, so a word the product has no page for is refused by the pipe
 * in `D51`'s one shape, naming the parameter — rather than reaching a query that answers `null`
 * and becoming a 404 that says nothing about which word was wrong. The description is required:
 * `openapi.contract.spec.ts` fails a parameter without one, so the sentence lives on the schema
 * that enforces it (`TP-439`).
 */
export const pageSlugSchema = z
  .enum(CONTENT_PAGE_SLUGS as [string, ...string[]])
  .describe(
    'Which content page to read. The ten pages whose words staff edit. The home page, the ' +
      'programme list, a programme and the destinations page are catalogue reads with their own ' +
      'endpoints, so they are not here.',
  )
  .meta({ example: 'about' });
