import type { ReactNode } from 'react';

import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import styles from './site-shell.module.css';

/**
 * The frame every page is drawn inside: a banner, the header, the page, the footer.
 *
 * It knows nothing about what the banner holds. Today the root layout passes the deal bar,
 * which belongs to the home feature because deals are its data; the shell is shared by every
 * feature and must not depend on any one of them.
 */
export function SiteShell({ banner, children }: { banner?: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.shell}>
      {banner}
      <SiteHeader />
      <main className={styles.main}>{children}</main>
      <SiteFooter />
    </div>
  );
}
