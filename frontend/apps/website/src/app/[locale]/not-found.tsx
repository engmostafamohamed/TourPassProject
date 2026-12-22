import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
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
export default async function NotFound() {
  const t = await getTranslations('notFound');

  return (
    <main className={styles.page}>
      <p className={styles.code}>{t('code')}</p>
      <h1 className={styles.title}>{t('title')}</h1>
      <p className={styles.body}>{t('body')}</p>
      <div className={styles.actions}>
        <Link href="/programs" className={styles.primary}>
          {t('seeProgrammes')}
        </Link>
        <Link href="/" className={styles.secondary}>
          {t('goHome')}
        </Link>
      </div>
    </main>
  );
}
