import { getTranslations } from 'next-intl/server';

import { CurrencySwitcher } from './currency-switcher';
import { LanguageSwitcher } from './language-switcher';
import { currencyToShow, fetchSettings } from '@/core/lib/currency';
import { CONTENT_PATHS } from '@/features/content';
import { Link } from '@/i18n/navigation';
import styles from './site-header.module.css';

/** The ring the prototype draws beside the wordmark: two circles, one of them broken. */
function Logo() {
  return (
    <span className={styles.mark} aria-hidden="true">
      <span className={styles.markInner} />
    </span>
  );
}

/**
 * The bar every page wears: the wordmark, the menu, the two preferences, and the thing a
 * visitor came to do.
 *
 * Sticky, as in the prototype, so "Book now" is reachable from the bottom of a long programme
 * page without scrolling back.
 *
 * The settings are read here rather than passed in. The currency switch is the only thing on
 * the site that needs to know which currencies are enabled, and threading that through the
 * layout and the shell would make every page carry a fact only the header uses. A failure
 * leaves the switch undrawn and nothing else — the same rule the deal bar follows.
 *
 * The "Pages" dropdown of the prototype was a flat list here while there were four links. With
 * nine it is a menu, as that comment said it would become — and it is a `<details>`, so it opens
 * with no JavaScript at all, is reachable by keyboard, and closes on Escape because the element
 * does that itself. It does not close on a click elsewhere, which is the one thing a scripted
 * menu would add and the only reason to write one.
 */
export async function SiteHeader() {
  const t = await getTranslations('nav');
  const settings = await fetchSettings().catch(() => null);
  const currency = settings ? await currencyToShow(settings) : null;

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label={t('brand')}>
          <Logo />
          <span className={styles.wordmark}>{t('brand')}</span>
        </Link>

        <nav className={styles.nav} aria-label={t('main')}>
          <Link href="/" className={styles.link}>
            {t('overview')}
          </Link>
          <Link href="/programs" className={styles.link}>
            {t('programmes')}
          </Link>
          <Link href="/destinations" className={styles.link}>
            {t('destinations')}
          </Link>

          <details className={styles.pages}>
            <summary className={styles.link}>{t('pages')}</summary>
            <div className={styles.menu}>
              {(['about', 'guides', 'journal', 'careers', 'faq', 'contact'] as const).map((page) => (
                <Link key={page} href={CONTENT_PATHS[page]} className={styles.menuLink}>
                  {t(page)}
                </Link>
              ))}
            </div>
          </details>
        </nav>

        <div className={styles.actions}>
          {settings && currency ? (
            <CurrencySwitcher currencies={settings.currencies} active={currency} />
          ) : null}
          <LanguageSwitcher />
          <Link href="/programs" className={styles.book}>
            {t('bookNow')}
          </Link>
        </div>
      </div>
    </header>
  );
}
