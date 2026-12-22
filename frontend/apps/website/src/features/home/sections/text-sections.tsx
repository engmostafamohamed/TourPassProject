import { getTranslations } from 'next-intl/server';

import { Section, SectionGrid } from './section';
import styles from './text-sections.module.css';

/**
 * The five sections that are words and nothing else: pillars, why, stats, how and the quote.
 *
 * They are in one file because they share one shape — a heading over a short list — and five
 * files of nine lines each would be five places to look for the same thing. Any of them that
 * grows a behaviour of its own moves out; none has one today.
 *
 * Every string comes from `messages/{en,ar}.json`, which is what `UC-S22` replaces when staff
 * can edit the website's texts in the admin.
 *
 * **The lists are numbered keys, not arrays.** `messages/*.json` could hold an array per
 * section, but a message file is translated by a person: a missing entry in an array shifts
 * every one after it and nothing says so, while a missing `pillar3Body` is a key that is
 * absent and that `messages.spec.ts` fails on. Three pillars and four steps is marketing copy
 * with a fixed shape, not a list that grows.
 */

const ONE_TO_THREE = [1, 2, 3] as const;
const ONE_TO_FOUR = [1, 2, 3, 4] as const;

/** Three claims, each one checkable: a licence number, a price, a live route. */
export async function Pillars() {
  const t = await getTranslations('home');

  return (
    <section className={styles.pillars}>
      <div className={styles.inner}>
        {ONE_TO_THREE.map((n) => (
          <div key={n} className={styles.pillar}>
            <h3 className={styles.pillarTitle}>{t(`pillar${String(n)}Title`)}</h3>
            <p className={styles.pillarBody}>{t(`pillar${String(n)}Body`)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** What "included" means here, said in three lines so it cannot be read two ways. */
export async function Why() {
  const t = await getTranslations('home');

  return (
    <Section kicker={t('whyKicker')} title={t('whyTitle')}>
      <ul className={styles.points}>
        {ONE_TO_THREE.map((n) => (
          <li key={n} className={styles.point}>
            <strong className={styles.lead}>{t(`why${String(n)}Lead`)}</strong> {t(`why${String(n)}Rest`)}
          </li>
        ))}
      </ul>
    </Section>
  );
}

/**
 * Four numbers about the business.
 *
 * Written, not counted. "1,900 travellers hosted" is a claim about the company; deriving it
 * from the rows in a seeded database would turn a true statement into a false one. The Arabic
 * writes its own digits (`١٩٠٠`), which is why the figure is a message and not a number this
 * file formats.
 */
export async function Stats() {
  const t = await getTranslations('home');

  return (
    <section className={styles.stats}>
      <div className={styles.statsInner}>
        {ONE_TO_FOUR.map((n) => (
          <div key={n}>
            <p className={styles.statN}>{t(`stat${String(n)}`)}</p>
            <p className={styles.statLabel}>{t(`stat${String(n)}Label`)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Browsing to airport pickup, in four steps. */
export async function How() {
  const t = await getTranslations('home');

  return (
    <Section kicker={t('howKicker')} title={t('howTitle')}>
      <SectionGrid>
        {ONE_TO_FOUR.map((n) => (
          <div key={n} className={styles.step}>
            <p className={styles.stepNum}>{t(`step${String(n)}Num`)}</p>
            <h3 className={styles.stepTitle}>{t(`step${String(n)}Title`)}</h3>
            <p className={styles.stepBody}>{t(`step${String(n)}Body`)}</p>
          </div>
        ))}
      </SectionGrid>
    </Section>
  );
}

/** One traveller, named, with where and when. */
export async function Testimonial() {
  const t = await getTranslations('home');

  return (
    <section className={styles.quote}>
      <figure className={styles.quoteInner}>
        <blockquote className={styles.quoteText}>{t('quote')}</blockquote>
        <figcaption className={styles.quoteWho}>
          <span className={styles.quoteName}>{t('quoteName')}</span>
          <span className={styles.quoteRole}>{t('quoteRole')}</span>
        </figcaption>
      </figure>
    </section>
  );
}
