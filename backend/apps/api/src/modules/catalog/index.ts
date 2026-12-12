/**
 * Everything outside this module may use, and nothing else.
 *
 * The domain rule is exported beside the query because the admin's preview will need the same
 * answer about one programme, and a second copy of "may a visitor see this" is how a draft
 * reaches a public page.
 */
export { CatalogModule } from './catalog.module.js';
export {
  ListProgrammesQuery,
  type ProgrammeFilters,
  type ProgrammeList,
  type ProgrammeListItem,
} from './application/queries/list-programmes.query.js';
export { isVisibleToVisitors, type ProgrammeStatus, type Publishable } from './domain/visibility.js';
