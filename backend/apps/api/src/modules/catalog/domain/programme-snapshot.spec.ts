import { describe, expect, it } from 'vitest';

import { programmeSnapshot, type SnapshotRows } from './programme-snapshot.js';

const rows = (over: Partial<SnapshotRows> = {}): SnapshotRows => ({
  type: { code: 'package' },
  title: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
  blurb: { en: 'Five days on the Nile.', ar: 'خمسة أيام على النيل.' },
  highlights: { en: ['A balloon at dawn'], ar: ['منطاد عند الفجر'] },
  includes: { en: ['Breakfast'], ar: ['الإفطار'] },
  excludes: { en: ['Flights'], ar: ['الطيران'] },
  days: 5,
  nights: 4,
  basePriceMinor: 138_000,
  currency: 'USD',
  depositPct: null,
  balanceDueDays: null,
  reminderDays: null,
  featured: true,
  category: 'standard',
  policy: { meeting: { en: 'Luxor airport', ar: 'مطار الأقصر' }, freeH: 24 },
  seo: {},
  cities: [{ city: { slug: 'luxor' } }, { city: { slug: 'aswan' } }],
  itinerary: [
    {
      dayNo: 1,
      title: { en: 'Arrive in Luxor', ar: 'الوصول إلى الأقصر' },
      body: { en: 'Met at the airport.', ar: 'الاستقبال في المطار.' },
      place: { slug: 'karnak' },
      startTime: '09:00',
      length: 180,
      lengthUnit: 'minutes',
      whyWorthIt: { en: 'The avenue of sphinxes.', ar: 'طريق الكباش.' },
      thingsToDo: { en: ['Walk the avenue'], ar: ['تمشّ في الطريق'] },
    },
  ],
  media: [{ position: 0, caption: null, media: { storageKey: 'catalog/programmes/a.jpg' } }],
  ...over,
});

describe('TP-59 the snapshot a revision holds', () => {
  it('TP-59 records the programme kind by its code and not its id', () => {
    // The kinds are rows in `programme_types` (`TP-33`), so a snapshot carrying the uuid would
    // restore against whatever that id happens to mean in the environment it is restored in.
    expect(programmeSnapshot(rows()).type).toBe('package');
  });

  it('TP-59 records the cities in the order they are visited', () => {
    // Cairo then Luxor then Aswan is a different holiday from the reverse.
    expect(programmeSnapshot(rows()).cities).toEqual(['luxor', 'aswan']);
  });

  it('TP-59 sorts the days rather than trusting the order it was handed', () => {
    const three = [3, 1, 2].map(
      (dayNo) => ({ ...rows().itinerary[0], dayNo }) as SnapshotRows['itinerary'][number],
    );

    expect(programmeSnapshot(rows({ itinerary: three })).itinerary.map((day) => day.dayNo)).toEqual([
      1, 2, 3,
    ]);
  });

  it('TP-59 sorts the photographs, and keeps the key rather than the id', () => {
    const shuffled = [
      { position: 2, caption: null, media: { storageKey: 'c.jpg' } },
      { position: 0, caption: { en: 'The temple', ar: 'المعبد' }, media: { storageKey: 'a.jpg' } },
      { position: 1, caption: null, media: { storageKey: 'b.jpg' } },
    ];

    expect(programmeSnapshot(rows({ media: shuffled })).photos).toEqual([
      { storageKey: 'a.jpg', position: 0, caption: { en: 'The temple', ar: 'المعبد' } },
      { storageKey: 'b.jpg', position: 1, caption: null },
      { storageKey: 'c.jpg', position: 2, caption: null },
    ]);
  });

  it('TP-59 keeps a place by its slug, and keeps "no place" as no place', () => {
    const withPlace = programmeSnapshot(rows()).itinerary[0];
    const noPlace = programmeSnapshot(
      rows({ itinerary: [{ ...rows().itinerary[0], place: null } as SnapshotRows['itinerary'][number]] }),
    ).itinerary[0];

    expect(withPlace?.placeSlug).toBe('karnak');
    expect(noPlace?.placeSlug).toBeNull();
  });

  it('TP-59 records an absent Arabic as absent, never filled in from the English', () => {
    // The whole reason this does not call `translatedOf`: that one answers a string for reading
    // and falls back to the other language, which would restore an Arabic nobody wrote.
    const snapshot = programmeSnapshot(rows({ title: { en: 'Only English' } }));

    expect(snapshot.title).toEqual({ en: 'Only English', ar: '' });
  });

  it('TP-59 records a null column as null', () => {
    expect(programmeSnapshot(rows({ blurb: null })).blurb).toBeNull();
  });

  it('TP-59 keeps the payment terms as they are, nulls included', () => {
    // Null is "the company's figure" and 0 is "no deposit" (`D72`), so a snapshot that turned
    // one into the other would restore a programme on terms nobody agreed.
    const company = programmeSnapshot(rows());
    const none = programmeSnapshot(rows({ depositPct: 0, balanceDueDays: 21, reminderDays: 5 }));

    expect([company.depositPct, company.balanceDueDays, company.reminderDays]).toEqual([null, null, null]);
    expect([none.depositPct, none.balanceDueDays, none.reminderDays]).toEqual([0, 21, 5]);
  });

  it('TP-59 holds nothing a restore must not put back', () => {
    const keys = Object.keys(programmeSnapshot(rows()));

    // Each of these is refused for its own reason and the reasons are in the file's header: the
    // slug is in every shared link, the status is what a restore is for, the version lives on the
    // revision row, and the calendar, the pricing rules and the deal all count real bookings.
    for (const forbidden of [
      'id',
      'slug',
      'status',
      'version',
      'publishAt',
      'departures',
      'schedule',
      'pricingRules',
      'deal',
    ]) {
      expect(keys, forbidden).not.toContain(forbidden);
    }
  });

  it('TP-59 survives being written to a Json column and read back', () => {
    // It goes into `ProgrammeRevision.snapshot`, so anything that does not survive JSON — a Date,
    // a Decimal, undefined — is a revision that restores something other than what was published.
    const snapshot = programmeSnapshot(rows());

    expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);
  });
});
