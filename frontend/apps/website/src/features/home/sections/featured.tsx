import Link from 'next/link';

import { ProgrammeCard, type ProgrammeListItem } from '../../programmes';
import * as copy from '../strings';
import { Section, SectionGrid } from './section';
import styles from './featured.module.css';

/**
 * The programmes staff have marked as featured.
 *
 * It draws the catalogue's own card rather than a home-page one: a second card would be a
 * second idea of what a programme looks like, and the first time the price line changes only
 * one of them would get it.
 */
export function FeaturedSection({ programmes }: { programmes: ProgrammeListItem[] }) {
  if (programmes.length === 0) return null;

  return (
    <Section kicker={copy.featured.kicker} title={copy.featured.title}>
      <SectionGrid>
        {programmes.map((programme) => (
          <ProgrammeCard key={programme.slug} programme={programme} />
        ))}
      </SectionGrid>

      <p className={styles.all}>
        <Link href="/programs" className={styles.link}>
          See every programme →
        </Link>
      </p>
    </Section>
  );
}
