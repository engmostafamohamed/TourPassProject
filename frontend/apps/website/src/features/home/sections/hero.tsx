import Link from 'next/link';

import * as copy from '../strings';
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
export function Hero() {
  return (
    <section className={styles.hero}>
      <div className={styles.inner}>
        <p className={styles.kicker}>{copy.hero.kicker}</p>
        <h1 className={styles.title}>{copy.hero.title}</h1>
        <p className={styles.body}>{copy.hero.body}</p>

        <div className={styles.actions}>
          <Link href="/programs" className={styles.primary}>
            {copy.hero.browse}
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
          {copy.hero.rated}
        </p>
      </div>
    </section>
  );
}
