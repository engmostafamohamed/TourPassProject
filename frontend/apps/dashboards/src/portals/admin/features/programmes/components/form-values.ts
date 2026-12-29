import type { AdminProgramme, ProgrammeEdits } from '../api';

/**
 * The programme as the form holds it.
 *
 * Everything the save takes, including the fields this screen does not show yet — the blurb, the
 * three lists, the cities, `featured` and the category. **The save is a form and not a patch**, so
 * sending them back unchanged is how they survive; dropping them would mean a screen that edits
 * the title quietly deleting whatever somebody wrote in the blurb. The screens that edit them are
 * `TP-56` and `TP-58`, and each sends the whole form too.
 */
export function valuesFrom(programme: AdminProgramme): ProgrammeEdits {
  return {
    slug: programme.slug,
    type: programme.type,
    title: programme.title,
    blurb: programme.blurb,
    highlights: programme.highlights,
    includes: programme.includes,
    excludes: programme.excludes,
    days: programme.days,
    nights: programme.nights,
    basePriceMinor: programme.basePriceMinor,
    depositPct: programme.depositPct,
    balanceDueDays: programme.balanceDueDays,
    reminderDays: programme.reminderDays,
    featured: programme.featured,
    category: programme.category,
    cities: programme.cities,
  };
}
