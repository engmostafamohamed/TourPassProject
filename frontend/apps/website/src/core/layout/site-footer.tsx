import { getTranslations } from 'next-intl/server';

import { CONTENT_PATHS } from '@/features/content';
import { Link } from '@/i18n/navigation';
import styles from './site-footer.module.css';

/**
 * The foot of every page.
 *
 * It lists only pages that exist, which is why it carried two links until `TP-38`: the
 * prototype's footer has About, Guides, Journal, Careers and FAQ, and every one of them was
 * `UC-W06` and unbuilt. A link to a page that 404s is worse than no link, so they arrived with
 * the pages they point at.
 *
 * The four legal pages are **still not here**, and that is the same rule: they are seeded as
 * drafts with no words in them, because a privacy policy is not something to write from a design
 * file (`UC-W06` criterion 3). They appear the day somebody publishes them.
 */
export async function SiteFooter() {
  const t = await getTranslations('nav');
  const foot = await getTranslations('footer');

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <span className={styles.wordmark}>{t('brand')}</span>
          <p className={styles.tagline}>{foot('tagline')}</p>
        </div>

        <nav className={styles.links} aria-label={t('footer')}>
          <Link href="/programs" className={styles.link}>
            {t('programmes')}
          </Link>
          <Link href="/destinations" className={styles.link}>
            {t('destinations')}
          </Link>
          {(['about', 'guides', 'journal', 'careers', 'faq', 'contact'] as const).map((page) => (
            <Link key={page} href={CONTENT_PATHS[page]} className={styles.link}>
              {t(page)}
            </Link>
          ))}
        </nav>
      </div>

      <p className={styles.rights}>
        © {new Date().getFullYear()} {foot('rights')}
      </p>
    </footer>
  );
}
