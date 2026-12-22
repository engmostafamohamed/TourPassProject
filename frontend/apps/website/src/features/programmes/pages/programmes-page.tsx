import { formatNumber, pickText, type Language } from '@tourpass/shared';
import { getLocale, getTranslations } from 'next-intl/server';

import { fetchProgrammes, type ProgrammeList } from '../api';
import { hasAnyFilter, type ProgrammeFilters } from '../filters';
import { ProgrammeCard } from '../components/programme-card';
import { ProgrammeFiltersBar, type FilterOptions } from '../components/programme-filters';
import { getPathname } from '@/i18n/navigation';
import styles from './programmes-page.module.css';

/**
 * `/programs` — the list a visitor browses.
 *
 * A server component: the API is reached from the server, so the browser gets HTML with the
 * programmes already in it. That matters for the public site specifically — this is the page
 * search engines read, and it is the first paint on a phone on a hotel's wifi.
 */
export async function ProgrammesPage({ filters, currency }: { filters: ProgrammeFilters; currency: string }) {
  const locale = (await getLocale()) as Language;
  const t = await getTranslations('programmes');

  let list: ProgrammeList | null = null;
  let failed = false;

  try {
    list = await fetchProgrammes(filters, currency);
  } catch (error) {
    // The visitor is told the list could not load. What went wrong goes to the server log,
    // with the request id the API returned.
    console.error('[programmes] the list could not be loaded', error);
    failed = true;
  }

  return (
    <main className={styles.page}>
      <div>
        <h1 className={styles.heading}>{t('heading')}</h1>
        {list ? (
          <p className={styles.count}>
            {list.total === 0
              ? t('noResults')
              : list.total === 1
                ? t('tripsOne')
                : t('tripsMany', { count: formatNumber(list.total, locale) })}
          </p>
        ) : null}
      </div>

      <ProgrammeFiltersBar filters={filters} options={optionsFrom(list, locale)} currency={currency} />

      {failed ? <p className={styles.failed}>{t('listUnavailable')}</p> : null}

      {list && list.items.length > 0 ? (
        <div className={styles.grid}>
          {list.items.map((programme) => (
            <ProgrammeCard key={programme.slug} programme={programme} />
          ))}
        </div>
      ) : null}

      {list && list.items.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>{t('noResultsTitle')}</p>
          <p className={styles.emptyBody}>
            {hasAnyFilter(filters) ? t('noResultsBody') : t('nonePublished')}
          </p>
          {hasAnyFilter(filters) ? (
            <a className={styles.emptyAction} href={getPathname({ href: '/programs', locale })}>
              {t('clearTheFilters')}
            </a>
          ) : null}
        </div>
      ) : null}
    </main>
  );
}

/**
 * The cities and types to offer, taken from what came back.
 *
 * Derived from the list rather than fetched: there is no endpoint for either yet (`/cities` is
 * TP-36's), and a second request to populate two dropdowns is not worth one. The cost is
 * honest and worth stating — a filter narrows to what is on the page now, so filtering by city
 * then by type can offer fewer cities than the unfiltered list has. `TP-36` replaces this.
 */
function optionsFrom(list: ProgrammeList | null, locale: Language): FilterOptions {
  const cities = new Map<string, string>();
  const types = new Map<string, string>();

  for (const programme of list?.items ?? []) {
    for (const city of programme.cities) cities.set(city.slug, pickText(city.name, locale));
    types.set(programme.type, pickText(programme.typeName, locale));
  }

  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, locale);

  return {
    cities: [...cities].map(([slug, name]) => ({ slug, name })).sort(byName),
    types: [...types].map(([code, name]) => ({ code, name })).sort(byName),
  };
}
