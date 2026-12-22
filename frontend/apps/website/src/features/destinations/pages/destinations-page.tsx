import { getTranslations } from 'next-intl/server';

import { fetchCities } from '../api';
import { CityCard } from '../components/city-card';
import styles from './destinations-page.module.css';

/**
 * `/destinations` — every city we operate in, as a place to start from.
 *
 * It shows them all, the ones with nothing on sale included: a visitor who opened this page
 * asked where we work, and a city missing from the map reads as a city we do not go to. The
 * home page's strip is the opposite — there a card saying "nothing on sale today" is an
 * invitation to a dead end, so it leaves them out.
 *
 * The prototype puts the AI city guide under the grid. That is `TpExplore`, which is `v1.3.0`,
 * so the page ends at the grid today.
 */
export async function DestinationsPage() {
  const t = await getTranslations('destinations');
  const cities = await fetchCities();

  return (
    <>
      <section className={styles.intro}>
        <div className={styles.inner}>
          <p className={styles.kicker}>{t('kicker')}</p>
          <h1 className={styles.title}>{t('title')}</h1>
          <p className={styles.body}>{t('body')}</p>
        </div>
      </section>

      <section className={styles.cities}>
        <div className={styles.gridWrap}>
          <div className={styles.grid}>
            {cities.map((city, i) => (
              <CityCard key={city.slug} city={city} tone={i} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
