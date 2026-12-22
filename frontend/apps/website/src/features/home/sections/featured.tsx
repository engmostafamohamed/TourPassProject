import { getTranslations } from 'next-intl/server';

import { ProgrammeCard, type ProgrammeListItem } from '../../programmes';
import { Link } from '@/i18n/navigation';
import { Section, SectionGrid } from './section';
import styles from './featured.module.css';

/**
 * The programmes staff have marked as featured.
 *
 * It draws the catalogue's own card rather than a home-page one: a second card would be a
 * second idea of what a programme looks like, and the first time the price line changes only
 * one of them would get it.
 */
export async function FeaturedSection({ programmes }: { programmes: ProgrammeListItem[] }) {
  if (programmes.length === 0) return null;

  const t = await getTranslations('home');

  return (
    <Section kicker={t('featuredKicker')} title={t('featuredTitle')}>
      <SectionGrid>
        {programmes.map((programme) => (
          <ProgrammeCard key={programme.slug} programme={programme} />
        ))}
      </SectionGrid>

      <p className={styles.all}>
        {/* The arrow is drawn by the stylesheet, which mirrors it in Arabic. A `→` written
            here would point out of an RTL page, away from the link it belongs to. */}
        <Link href="/programs" className={styles.link}>
          {t('featuredSeeAll')}
        </Link>
      </p>
    </Section>
  );
}
