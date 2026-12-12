import type { ProgrammeFilters } from '../filters';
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
 */
export function ProgrammeFiltersBar({
  filters,
  options,
}: {
  filters: ProgrammeFilters;
  options: FilterOptions;
}) {
  return (
    <form className={styles.bar} method="get" action="/programs">
      <div className={styles.field}>
        <label className={styles.label} htmlFor="filter-search">
          Search
        </label>
        <input
          id="filter-search"
          name="search"
          type="search"
          className={styles.control}
          defaultValue={filters.search ?? ''}
          placeholder="Pyramids, Nile, diving"
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="filter-type">
          Type
        </label>
        <select id="filter-type" name="type" className={styles.control} defaultValue={filters.type ?? ''}>
          <option value="">Any type</option>
          {options.types.map((type) => (
            <option key={type.code} value={type.code}>
              {type.name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="filter-city">
          City
        </label>
        <select id="filter-city" name="city" className={styles.control} defaultValue={filters.city ?? ''}>
          <option value="">Anywhere</option>
          {options.cities.map((city) => (
            <option key={city.slug} value={city.slug}>
              {city.name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="filter-max-price">
          Up to (USD)
        </label>
        <input
          id="filter-max-price"
          name="maxPrice"
          type="number"
          min="0"
          step="10"
          className={styles.control}
          defaultValue={filters.maxPrice ?? ''}
        />
      </div>

      <div className={styles.actions}>
        <a className={styles.clear} href="/programs">
          Clear
        </a>
        <button className={styles.apply} type="submit">
          Apply
        </button>
      </div>
    </form>
  );
}
