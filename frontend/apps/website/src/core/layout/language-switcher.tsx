'use client';

import { LANGUAGES, LANGUAGE_NAME, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';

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
 * `LANGUAGE_NAME` spells each language in itself, because somebody looking for Arabic on an
 * English page is looking for "العربية" and "Arabic" is no help to them.
 *
 * `prefetch={false}`: prefetching the whole site in the other language, on every page, to serve
 * the few visitors who switch is a lot of traffic for a two-item list.
 */
export function LanguageSwitcher() {
  const active = useLocale();
  const path = usePathname();
  const t = useTranslations('prefs');

  return (
    <nav className={styles.group} aria-label={t('language')}>
      {LANGUAGES.map((language: Language) => (
        <Link
          key={language}
          href={path}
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
