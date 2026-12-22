import { LANGUAGES, DEFAULT_LANGUAGE } from '@tourpass/shared';
import { defineRouting } from 'next-intl/routing';

/**
 * Which languages the site answers in, and where each one lives in the address.
 *
 * `localePrefix: 'as-needed'` keeps English where it has always been — `/`, `/programmes`,
 * `/book/cairo4` — and puts Arabic under `/ar`, which is what `UC-W07`'s first acceptance
 * criterion asks for in those words. The alternative, prefixing both, would have moved every
 * English address the site has published since `TP-33` and broken every link to it.
 *
 * The languages themselves come from `@tourpass/shared`, not from here: the dashboards answer
 * the same question and a second list is a second list that drifts.
 */
export const routing = defineRouting({
  locales: LANGUAGES,
  defaultLocale: DEFAULT_LANGUAGE,
  localePrefix: 'as-needed',
});
