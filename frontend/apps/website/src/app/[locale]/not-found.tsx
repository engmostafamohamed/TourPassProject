import Link from 'next/link';

import styles from './not-found.module.css';

/**
 * The 404 page, for every route.
 *
 * A programme that is a draft, archived or scheduled for later lands here too, and says the
 * same thing as a URL that never existed — the API answers 404 to all of them on purpose, so
 * nobody can learn which slugs are being prepared by reading error pages.
 *
 * It offers a way on rather than only an apology: most people arriving here mistyped a link
 * or followed an old one, and the programme list is where they were going.
 */
export default function NotFound() {
  return (
    <main className={styles.page}>
      <p className={styles.code}>404</p>
      <h1 className={styles.title}>We could not find that page</h1>
      <p className={styles.body}>
        The link may be old, or the trip may no longer be on sale. Everything we are running right now is on
        the programmes page.
      </p>
      <div className={styles.actions}>
        <Link href="/programs" className={styles.primary}>
          See all programmes
        </Link>
        <Link href="/" className={styles.secondary}>
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
