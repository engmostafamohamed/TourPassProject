import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import styles from './site-footer.module.css';

/**
 * The foot of every page.
 *
 * It lists only pages that exist. The prototype's footer carries About, Guides, Journal,
 * Careers and FAQ, and every one of them is `UC-W06`, not yet built; a link to a page that
 * 404s is worse than no link, so they arrive with the page they point at.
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
        </nav>
      </div>

      <p className={styles.rights}>
        © {new Date().getFullYear()} {foot('rights')}
      </p>
    </footer>
  );
}
