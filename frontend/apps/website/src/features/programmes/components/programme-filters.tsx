import { getLocale, getTranslations } from 'next-intl/server';

import type { ProgrammeFilters } from '../filters';
import { getPathname } from '@/i18n/navigation';
import styles from './programme-filters.module.css';

/** The cities and types the list can be narrowed by, as the page found them. */
export interface FilterOptions {
  cities: { slug: string; name: string }[];
  types: { code: string; name: string }[];
}

/**
 * The filter bar.
 *
 * A plain `<form method="get">`, which is the whole reason it needs no JavaScript: submitting
 * it puts the fields in the query string, which is exactly where the filters live. The back
 * button, a bookmark and a shared link then all work without anything being wired up for them.
 *
 * Every control has a `<label>` tied to it by id (CLAUDE.md), not a placeholder pretending to
 * be one — a placeholder disappears as soon as you type and is invisible to a screen reader.
 *
 * **The price label names the currency the visitor is reading**, and the API reads the bound in
 * the same one. "Up to 10,000" meant ten thousand *dollars* to somebody reading pounds before
 * `TP-39`, which is every trip in the catalogue and a filter that looks broken.
 *
 * `action` goes through `getPathname` so an Arabic form submits to `/ar/programs`. A bare
 * `/programs` would answer in English and drop the visitor's language on the first search.
 */
export async function ProgrammeFiltersBar({
  filters,
  options,
  currency,
}: {
  filters: ProgrammeFilters;
  options: FilterOptions;
  currency: string;
}) {
  const locale = await getLocale();
  const t = await getTranslations('programmes');
  const action = getPathname({ href: '/programs', locale });

  return (
    <form className={styles.bar} method="get" action={action}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="filter-search">
          {t('search')}
        </label>
        <input
          id="filter-search"
          name="search"
          type="search"
          className={styles.control}
          defaultValue={filters.search ?? ''}
          placeholder={t('searchPlaceholder')}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="filter-type">
          {t('type')}
        </label>
        <select id="filter-type" name="type" className={styles.control} defaultValue={filters.type ?? ''}>
          <option value="">{t('anyType')}</option>
          {options.types.map((type) => (
            <option key={type.code} value={type.code}>
              {type.name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="filter-city">
          {t('city')}
        </label>
        <select id="filter-city" name="city" className={styles.control} defaultValue={filters.city ?? ''}>
          <option value="">{t('anywhere')}</option>
          {options.cities.map((city) => (
            <option key={city.slug} value={city.slug}>
              {city.name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="filter-max-price">
          {t('upTo', { currency })}
        </label>
        <input
          id="filter-max-price"
          name="maxPrice"
          type="number"
          min="0"
          step="10"
          // The figure a visitor types is in their own currency, and a number field is read in
          // Latin digits by every browser. `dir="ltr"` keeps the minus sign and the thousands
          // where a number puts them, inside an Arabic page.
          dir="ltr"
          className={styles.control}
          defaultValue={filters.maxPrice ?? ''}
        />
      </div>

      <div className={styles.actions}>
        <a className={styles.clear} href={action}>
          {t('clear')}
        </a>
        <button className={styles.apply} type="submit">
          {t('apply')}
        </button>
      </div>
    </form>
  );
}
