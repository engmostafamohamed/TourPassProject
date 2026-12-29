import { describe, expect, it } from 'vitest';

import { ALL_SECTIONS, MENU_ORDER, menuFor, type Section } from './admin-menu';

/**
 * `TP-54`, criterion 3: *"the menu shows only the sections their role allows"*.
 *
 * A pure function over the map the server sent, so these are the cheapest tests in the portal and
 * the ones that say the most: hiding a section is what the criterion is, and the alternative to
 * testing it here is clicking through nine roles by hand.
 */

const levelsOf = (...sections: Section[]) =>
  Object.fromEntries(sections.map((section) => [section, 1 as const]));

describe('TP-54 the back office menu', () => {
  it('covers every section the product has, and invents none', () => {
    // `MENU_ORDER` is its own list because the menu is in the prototype's order and the contract
    // is alphabetical. Two lists is two lists; this is what keeps them the same sixteen — and it
    // reads the contract, so a section added on the server fails here until the menu has it.
    expect([...MENU_ORDER].sort()).toEqual([...ALL_SECTIONS].sort());
    expect(ALL_SECTIONS).toHaveLength(16);
  });

  it('opens with the overview, as the prototype does', () => {
    // Not alphabetical, which would put Agents first: nobody opens the back office to look at
    // agents before they look at today.
    expect(MENU_ORDER[0]).toBe('overview');
    expect(MENU_ORDER.at(-1)).toBe('settings');
  });

  it('draws only the sections the role reaches', () => {
    const menu = menuFor(levelsOf('bookings', 'programmes'));

    expect(menu.map((item) => item.section)).toEqual(['bookings', 'programmes']);
  });

  it('keeps the prototype’s order whatever order the server answered in', () => {
    // `levels` is a JSON object and nothing promises its key order, so the order has to come from
    // `MENU_ORDER` and never from the response.
    const menu = menuFor({ settings: 3, bookings: 2, overview: 1 });

    expect(menu.map((item) => item.section)).toEqual(['overview', 'bookings', 'settings']);
  });

  it('hides a section that is absent, and one that arrives as an explicit 0', () => {
    // Absent is how the API answers it (`D37`), and the contract's own type now refuses a 0 —
    // hence the cast. The case is still worth a test, because `levels` comes off the wire and
    // nothing parses a response at run time: a menu that drew a 0 would offer a section every
    // route behind it refuses.
    expect(menuFor({})).toEqual([]);
    expect(menuFor({ bookings: 0 as unknown as 1 })).toEqual([]);
  });

  it('draws the whole menu for a role that reaches everything', () => {
    const menu = menuFor(levelsOf(...ALL_SECTIONS));

    expect(menu.map((item) => item.section)).toEqual([...MENU_ORDER]);
  });

  it('sends the overview to the root and every other section to its own path', () => {
    const menu = menuFor(levelsOf('overview', 'bookings'));

    expect(menu).toEqual([
      { section: 'overview', path: '/' },
      { section: 'bookings', path: '/bookings' },
    ]);
  });
});
