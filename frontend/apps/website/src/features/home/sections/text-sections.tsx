import * as copy from '../strings';
import { Section, SectionGrid } from './section';
import styles from './text-sections.module.css';

/**
 * The five sections that are words and nothing else: pillars, why, stats, how and the quote.
 *
 * They are in one file because they share one shape — a heading over a short list — and five
 * files of nine lines each would be five places to look for the same thing. Any of them that
 * grows a behaviour of its own moves out; none has one today.
 *
 * Every string comes from `features/site/strings.ts`, which is what `UC-S22` replaces when
 * staff can edit the website's texts in the admin.
 */

/** Three claims, each one checkable: a licence number, a price, a live route. */
export function Pillars() {
  return (
    <section className={styles.pillars}>
      <div className={styles.inner}>
        {copy.pillars.map((pillar) => (
          <div key={pillar.title} className={styles.pillar}>
            <h3 className={styles.pillarTitle}>{pillar.title}</h3>
            <p className={styles.pillarBody}>{pillar.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** What "included" means here, said in three lines so it cannot be read two ways. */
export function Why() {
  return (
    <Section kicker={copy.why.kicker} title={copy.why.title}>
      <ul className={styles.points}>
        {copy.why.points.map((point) => (
          <li key={point.lead} className={styles.point}>
            <strong className={styles.lead}>{point.lead}</strong> {point.rest}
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
 * from the rows in a seeded database would turn a true statement into a false one.
 */
export function Stats() {
  return (
    <section className={styles.stats}>
      <div className={styles.statsInner}>
        {copy.stats.map((stat) => (
          <div key={stat.label}>
            <p className={styles.statN}>{stat.n}</p>
            <p className={styles.statLabel}>{stat.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Browsing to airport pickup, in four steps. */
export function How() {
  return (
    <Section kicker={copy.how.kicker} title={copy.how.title}>
      <SectionGrid>
        {copy.how.steps.map((step) => (
          <div key={step.num} className={styles.step}>
            <p className={styles.stepNum}>{step.num}</p>
            <h3 className={styles.stepTitle}>{step.title}</h3>
            <p className={styles.stepBody}>{step.body}</p>
          </div>
        ))}
      </SectionGrid>
    </Section>
  );
}

/** One traveller, named, with where and when. */
export function Testimonial() {
  return (
    <section className={styles.quote}>
      <figure className={styles.quoteInner}>
        <blockquote className={styles.quoteText}>{copy.testimonial.quote}</blockquote>
        <figcaption className={styles.quoteWho}>
          <span className={styles.quoteName}>{copy.testimonial.name}</span>
          <span className={styles.quoteRole}>{copy.testimonial.role}</span>
        </figcaption>
      </figure>
    </section>
  );
}
