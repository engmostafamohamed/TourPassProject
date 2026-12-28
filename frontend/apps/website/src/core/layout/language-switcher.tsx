'use client';

import { LANGUAGES, LANGUAGE_NAME, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import { Link, usePathname } from '@/i18n/navigation';
import styles from './language-switcher.module.css';

/**
 * English or Arabic, each named in its own script.
 *
 * **Two links, not a `<select>` and not a button.** Switching language is a change of address
 * here — `/programs` and `/ar/programs` are two pages — so a link is what it actually is: it
 * works without JavaScript, a search engine follows it, and a visitor can open the other
 * language in a new tab. `next-intl`'s middleware writes the cookie that remembers the choice
 * when they arrive, so nothing has to be stored from here.
 *
 * `'use client'` for one reason: `usePathname` is how it points at **the same page** in the
 * other language. A server component cannot ask what path it is on, and a switch that always
 * went to the home page would throw away whatever the visitor was reading.
 *
 * **It carries the query string too, and that is `TP-460`** (`D60`). `usePathname` answers with
 * a path and no search, so until this the switch sent `/book/luxaswan5?offer=<token>` to
 * `/ar/book/luxaswan5` — the waitlist offer the email had just granted, gone — and
 * `/programs?city=luxor` back to all twelve programmes. The filter, the offer and the
 * destination a visitor chose are all in the search, and the one page they are looking at is
 * the page the switch is supposed to reach.
 *
 * `useSearchParams` costs this site nothing, which is the measurement the decision rests on: it
 * would opt a **statically rendered** tree into client rendering, and `next build` reports every
 * route here as `ƒ (Dynamic)` — each one reads the currency cookie, the live API or its own
 * `searchParams`. The only static route is Next's own built-in `/_not-found`, which does not
 * render this shell. So no `<Suspense>` boundary is needed and no page has to thread its search
 * down into the header.
 *
 * `.toString()` rather than rebuilding the parameters: it keeps their order and keeps a repeated
 * key (`?city=luxor&city=aswan`), which an object would collapse to one.
 *
 * `LANGUAGE_NAME` spells each language in itself, because somebody looking for Arabic on an
 * English page is looking for "العربية" and "Arabic" is no help to them.
 *
 * `prefetch={false}`: prefetching the whole site in the other language, on every page, to serve
 * the few visitors who switch is a lot of traffic for a two-item list.
 */
export function LanguageSwitcher() {
  const active = useLocale();
  const path = usePathname();
  const search = useSearchParams().toString();
  const here = search === '' ? path : `${path}?${search}`;
  const t = useTranslations('prefs');

  return (
    <nav className={styles.group} aria-label={t('language')}>
      {LANGUAGES.map((language: Language) => (
        <Link
          key={language}
          href={here}
          locale={language}
          prefetch={false}
          lang={language}
          aria-current={language === active ? 'true' : undefined}
          className={language === active ? styles.on : styles.off}
        >
          {LANGUAGE_NAME[language]}
        </Link>
      ))}
    </nav>
  );
}
