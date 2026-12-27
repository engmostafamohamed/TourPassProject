import { type Language } from '@tourpass/shared';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import ar from '../../messages/ar.json';
import en from '../../messages/en.json';

/**
 * The i18n a test renders inside.
 *
 * **The real catalogues, both of them.** A key nobody has written fails here exactly as it would
 * on the page, and a sentence that exists in English and not in Arabic fails the Arabic test —
 * which is the whole reason a harness like this is worth having rather than a map of three
 * strings.
 *
 * The pages have two kinds of component and this covers both. A client component reads its
 * messages from React context, so `renderIn` wraps it in the provider the app itself uses. A
 * server component reads them from the request, which a test has not got — `next-intl/server` is
 * stubbed in `vitest.setup.ts` against these same catalogues, and such a component is rendered
 * by awaiting it: `renderIn('ar', await CityCard({ ... }))`.
 */
export const MESSAGES: Record<Language, Record<string, unknown>> = { en, ar };

/** What the stubbed `next-intl/server` answers with. Set by `renderIn`, read by the stub. */
export const testLocale = { current: 'en' as Language };

/** The markup a component puts out, in one language. */
export function renderIn(locale: Language, element: ReactElement): string {
  testLocale.current = locale;

  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="Africa/Cairo">
      {element}
    </NextIntlClientProvider>,
  );
}

/**
 * The words out of some markup, with every tag taken away.
 *
 * For the assertions that are about what a visitor **reads**: a CSS-module class name carries a
 * hash, so "no Latin digits anywhere in this Arabic sentence" is false of the markup and true of
 * the sentence. Shared, because the first two specs that wanted it both wrote the same line.
 */
export function textOf(markup: string): string {
  return markup.replace(/<[^>]*>/gu, '');
}

/**
 * Sets the language for a server component that is awaited rather than rendered.
 *
 * `await CityCard({ … })` runs the component's own `getLocale()` **before** `renderIn` is
 * reached, so the language has to be set first.
 */
export function inLanguage(locale: Language): Language {
  testLocale.current = locale;

  return locale;
}
