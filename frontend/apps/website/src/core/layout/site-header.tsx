import Link from 'next/link';

import { nav } from './strings';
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
 * The bar every page wears: the wordmark, the menu, and the two things a visitor came to do.
 *
 * Sticky, as in the prototype, so "Book now" is reachable from the bottom of a long programme
 * page without scrolling back. It renders on the server and holds no state: the language and
 * currency switches arrive with `TP-39`, which is also what makes the whole page Arabic.
 *
 * The "Pages" dropdown of the prototype is a flat list here. A menu that opens needs
 * JavaScript, a focus trap and an escape key, and with four links behind it that is machinery
 * around nothing — it becomes a menu when there are enough pages to need one.
 */
export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label="TourPass">
          <Logo />
          <span className={styles.wordmark}>TourPass</span>
        </Link>

        <nav className={styles.nav} aria-label="Main">
          <Link href="/" className={styles.link}>
            {nav.overview}
          </Link>
          <Link href="/programs" className={styles.link}>
            {nav.programmes}
          </Link>
          {/*
            Destinations is UC-W15 and is not built. The menu lists pages that exist: a link
            to a 404 is worse than a missing link, and the string is already here waiting.
          */}
        </nav>

        <div className={styles.actions}>
          <Link href="/programs" className={styles.book}>
            {nav.bookNow}
          </Link>
        </div>
      </div>
    </header>
  );
}
