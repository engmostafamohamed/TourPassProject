import type { ReactNode } from 'react';

import styles from './section.module.css';

/**
 * A home-page section: a kicker, a heading and whatever the section puts under them.
 *
 * Eleven sections share this. Without it each one restates the container, the maximum width
 * and the two heading styles, and the first time the spacing changes it changes in ten of them.
 */
export function Section({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <section className={styles.section}>
      <div className={styles.inner}>
        <p className={styles.kicker}>{kicker}</p>
        <h2 className={styles.title}>{title}</h2>
        {children}
      </div>
    </section>
  );
}

/** The usual body of a section: cards that reflow from one column to four. */
export function SectionGrid({ children }: { children: ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}
