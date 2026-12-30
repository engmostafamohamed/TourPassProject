/** Everything outside this module may use, and nothing else. */
export { CmsModule } from './cms.module.js';
export { GetPageQuery, type ContentPage } from './application/queries/get-page.query.js';
export {
  CONTENT_PAGES,
  CONTENT_PAGE_SLUGS,
  LEGAL_PAGES,
  isContentPageSlug,
  sectionsOf,
  type ContentPageSlug,
  type SectionId,
} from './domain/page.js';
