/** The feature's only public API: a route or another feature imports from here, never inside. */
export { fetchContentPage } from './api';
export type { ContentPage, ContentPageSlug, SectionId } from './api';
export { CONTENT_PATHS } from './paths';
export { ContentPage as ContentPageView } from './pages/content-page';
// For the one page whose layout is its own: Contact puts the intro and the ways to reach the
// team in one column and the form in another (`UC-W08`), which no single-column `ContentPage`
// can express. It reuses the reader and the head rather than writing a second copy of either.
export { ContentIntro, type ReadText } from './components/sections';
export { readerFor } from './pages/content-page';
