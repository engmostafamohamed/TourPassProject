import { Module } from '@nestjs/common';

import { GetPageQuery } from './application/queries/get-page.query.js';

/**
 * CMS: the `pages`, `cms_texts` and `posts` tables — the words of the site and the blocks they
 * sit in.
 *
 * The twelfth domain module, and the first thing to write to three tables that have existed
 * since `TP-88` with nothing touching them. It imports nothing: a page is words and an order, and
 * neither needs a price, a departure or a customer.
 *
 * The split between this module and `catalog` is the split between a page whose words are typed
 * and one whose content is computed. The home page, the programme list, a programme and the
 * destinations page are `catalog`'s and have their own queries; these ten are words.
 */
@Module({
  providers: [GetPageQuery],
  exports: [GetPageQuery],
})
export class CmsModule {}
