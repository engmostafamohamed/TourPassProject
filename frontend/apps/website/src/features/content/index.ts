/** The feature's only public API: a route or another feature imports from here, never inside. */
export { fetchContentPage } from './api';
export type { ContentPage, ContentPageSlug, SectionId } from './api';
export { CONTENT_PATHS } from './paths';
export { ContentPage as ContentPageView } from './pages/content-page';
