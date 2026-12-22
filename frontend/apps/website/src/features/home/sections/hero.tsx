import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import styles from './hero.module.css';

/**
 * The first screen: what this is, and the two things to do about it.
 *
 * The prototype puts a photo and a floating "20% deposit confirms" card beside the text. The
 * card is not copied: it quotes $276 and $1,104 against no programme, which is a price on a
 * page that nothing computed — exactly what D7 exists to stop. The deposit is stated in words
 * instead, and the real numbers live on a programme's own price panel where a quote produced
 * them.
 *
 * The photo is not copied either: nothing in the database can yet say which picture belongs
 * to the home page. It arrives with the admin's media editor.
 */
export async function Hero() {
  const t = await getTranslations('home');

  return (
    <section className={styles.hero}>
      <div className={styles.inner}>
        <p className={styles.kicker}>{t('heroKicker')}</p>
        <h1 className={styles.title}>{t('heroTitle')}</h1>
        <p className={styles.body}>{t('heroBody')}</p>

        <div className={styles.actions}>
          <Link href="/programs" className={styles.primary}>
            {t('heroBrowse')}
          </Link>
          {/*
            The prototype's second button goes to the contact page, which is UC-W08 and is not
            built. One button that works beats two where one is a dead end.
          */}
        </div>

        <p className={styles.rated}>
          <span className={styles.star} aria-hidden="true">
            ★
          </span>
          {t('heroRated')}
        </p>
      </div>
    </section>
  );
}
