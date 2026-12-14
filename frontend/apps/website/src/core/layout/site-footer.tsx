import Link from 'next/link';

import { footer, nav } from './strings';
import styles from './site-footer.module.css';

/**
 * The foot of every page.
 *
 * It lists only pages that exist. The prototype's footer carries About, Guides, Journal,
 * Careers and FAQ, and every one of them is `UC-W06`, not yet built; a link to a page that
 * 404s is worse than no link, so they arrive with the page they point at.
 */
export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <span className={styles.wordmark}>TourPass</span>
          <p className={styles.tagline}>{footer.tagline}</p>
        </div>

        <nav className={styles.links} aria-label="Footer">
          <Link href="/programs" className={styles.link}>
            {nav.programmes}
          </Link>
          <Link href="/destinations" className={styles.link}>
            {nav.destinations}
          </Link>
        </nav>
      </div>

      <p className={styles.rights}>
        © {new Date().getFullYear()} {footer.rights}
      </p>
    </footer>
  );
}
