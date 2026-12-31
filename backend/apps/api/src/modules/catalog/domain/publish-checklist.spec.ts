import { describe, expect, it } from 'vitest';

import {
  CHECKLIST_TABS,
  type ChecklistItemKey,
  isReadyToPublish,
  missingForPublish,
  type PublishCandidate,
  publishChecklist,
} from './publish-checklist.js';

/**
 * The ready-to-publish list (`UC-S07`, `TP-59` criterion 1, `TP-136`).
 *
 * Two things are asserted that a careless version gets wrong, and neither is visible to the
 * typechecker:
 *
 * 1. **Every item names a tab the editor actually has.** The whole point of sending `tab` is that
 *    `TP-60` links each missing item to the screen that fixes it; a tab nobody renders is a link
 *    to nothing, and nothing else in this repository would notice.
 * 2. **A complete programme returns items, all of them done** — not an empty list. The screen
 *    shows ticks as well as gaps, so "nothing is missing" and "nothing was checked" must not look
 *    the same.
 */

/** A programme with nothing wrong with it. Each test takes this away one field at a time. */
const READY: PublishCandidate = {
  type: 'package',
  title: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
  blurb: { en: 'Five days on the Nile.', ar: 'خمسة أيام على النيل.' },
  basePriceMinor: 69000,
  cityCount: 2,
  itinerary: [{ titleEn: 'Arrive in Luxor' }, { titleEn: 'Valley of the Kings' }],
  photoCount: 3,
  hasSchedule: true,
  meetingPoint: '',
};

const keysMissingFrom = (programme: PublishCandidate): ChecklistItemKey[] =>
  missingForPublish(programme).map((item) => item.key);

describe('TP-59 the ready-to-publish list', () => {
  it('TP-59 passes a complete programme, and still returns every item', () => {
    expect(isReadyToPublish(READY)).toBe(true);
    expect(missingForPublish(READY)).toEqual([]);

    // The list is what the screen draws, so a complete programme is nine ticks and not silence.
    const items = publishChecklist(READY);
    expect(items).toHaveLength(9);
    expect(items.every((item) => item.done)).toBe(true);
  });

  it('TP-59 names a tab the editor has, for every item', () => {
    // A day trip, so the one conditional item is in the list too.
    const everyItem = publishChecklist({ ...READY, type: 'day', meetingPoint: 'The Mena House' });

    for (const item of everyItem) {
      expect(CHECKLIST_TABS).toContain(item.tab);
    }
  });

  it('TP-59 gives every item a sentence somebody can act on', () => {
    for (const item of publishChecklist({ ...READY, type: 'day' })) {
      expect(item.message.trim().length).toBeGreaterThan(0);
      // Not a key, not a field path: this sentence is shown to a manager and is also what a
      // refusal carries in `details.fields` (`D51`).
      expect(item.message).not.toMatch(/^[a-z]+(\.[a-z]+)+$/i);
    }
  });

  describe.each([
    ['titleEn', { title: { en: '   ', ar: 'الأقصر' } }],
    ['titleAr', { title: { en: 'Luxor', ar: '' } }],
    ['blurbEn', { blurb: { en: '', ar: 'ملخص' } }],
    ['blurbAr', { blurb: { en: 'A summary.', ar: '  ' } }],
    ['cities', { cityCount: 0 }],
    ['itinerary', { itinerary: [] }],
    ['photo', { photoCount: 0 }],
    ['price', { basePriceMinor: 0 }],
    ['schedule', { hasSchedule: false }],
  ] as const)('with %s missing', (key, patch) => {
    it(`TP-59 reports ${key} and nothing else`, () => {
      const programme = { ...READY, ...patch };

      expect(keysMissingFrom(programme)).toEqual([key]);
      expect(isReadyToPublish(programme)).toBe(false);
    });
  });

  it('TP-59 treats a missing blurb as both languages missing', () => {
    // `blurb` is nullable in the database and null on a programme nobody has written one for, so
    // the two items have to read a null the same way an empty string reads.
    expect(keysMissingFrom({ ...READY, blurb: null })).toEqual(['blurbEn', 'blurbAr']);
  });

  it('TP-59 counts a day with no English title as no day', () => {
    // The prototype's own rule (`peErrDays`): at least one day with a title. A day row that
    // exists with an empty heading is not a written day.
    expect(keysMissingFrom({ ...READY, itinerary: [{ titleEn: '  ' }] })).toEqual(['itinerary']);
  });

  it('TP-59 reports everything at once, because the panel lists all of it', () => {
    const empty: PublishCandidate = {
      type: 'package',
      title: { en: '', ar: '' },
      blurb: null,
      basePriceMinor: 0,
      cityCount: 0,
      itinerary: [],
      photoCount: 0,
      hasSchedule: false,
      meetingPoint: '',
    };

    expect(keysMissingFrom(empty)).toEqual([
      'titleEn',
      'titleAr',
      'cities',
      'blurbEn',
      'blurbAr',
      'itinerary',
      'photo',
      'price',
      'schedule',
    ]);
  });

  describe('the meeting point, which only a day trip needs', () => {
    // Ported from `peXErrors`: `f.type === 'day' && !String(inf.start || '').trim()`. A day trip
    // has no hotel to be collected from, so where to meet is the whole arrangement.
    it('TP-59 asks a day trip for one', () => {
      expect(keysMissingFrom({ ...READY, type: 'day' })).toEqual(['meetingPoint']);
      expect(isReadyToPublish({ ...READY, type: 'day', meetingPoint: 'The Mena House' })).toBe(true);
    });

    it.each(['package', 'route'])('TP-59 does not ask a %s for one', (type) => {
      expect(keysMissingFrom({ ...READY, type })).toEqual([]);
      expect(publishChecklist({ ...READY, type }).map((item) => item.key)).not.toContain('meetingPoint');
    });
  });
});
