import * as copy from '../strings';
import styles from './trust.module.css';

/**
 * The licence line and the three store scores.
 *
 * Written, not measured: these are claims about the business, and the prototype writes them
 * too. The ratings a visitor can check are a programme's own, which come from the reviews
 * module and are counted.
 */
export function TrustBar() {
  return (
    <section className={styles.section}>
      <div className={styles.bar}>
        <p className={styles.line}>{copy.trust.line}</p>

        {copy.trust.scores.map((score) => (
          <div key={score} className={styles.score}>
            <span className={styles.stars} aria-hidden="true">
              ★★★★★
            </span>
            <span className={styles.label}>{score}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
