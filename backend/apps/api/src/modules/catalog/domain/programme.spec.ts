import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { ProgrammeStatus as PrismaProgrammeStatus } from '../../../generated/prisma/enums.js';
import {
  assertProgrammeEditable,
  assertProgrammeMove,
  canMoveProgramme,
  EDITABLE_PROGRAMME_STATUSES,
  INITIAL_PROGRAMME_STATUS,
  isEditableProgramme,
  PROGRAMME_MOVES,
  PROGRAMME_STATUSES,
} from './programme.js';

describe('TP-55 the programme status list', () => {
  // The guard that matters most in this file, and the one `booking.spec.ts` and `pricing-rules`
  // already carry. The type is hand-written so the domain stays testable without a database, and
  // a hand-written copy of a database enum is exactly the fault that shipped in TP-33.
  it('TP-55 holds exactly the statuses the database holds', () => {
    expect([...PROGRAMME_STATUSES].sort()).toEqual(Object.values(PrismaProgrammeStatus).sort());
  });

  it('TP-55 starts a programme as a draft, which is criterion 1', () => {
    expect(INITIAL_PROGRAMME_STATUS).toBe('draft');
  });
});

describe('TP-55 which programmes a save may touch', () => {
  it('TP-55 allows a live programme to be corrected', () => {
    // A wrong price on a published programme has to be fixable without withdrawing it first.
    expect(isEditableProgramme('published')).toBe(true);
    expect(isEditableProgramme('scheduled')).toBe(true);
    expect(isEditableProgramme('draft')).toBe(true);
  });

  it('TP-55 refuses an archived programme, and names the way out', () => {
    expect(isEditableProgramme('archived')).toBe(false);

    try {
      assertProgrammeEditable('archived');
      expect.unreachable('an archived programme must not be editable');
    } catch (error) {
      expect(isDomainError(error)).toBe(true);
      if (!isDomainError(error)) return;

      expect(error.code).toBe('PROGRAMME_STATE_INVALID');
      expect(error.status).toBe(409);
      expect(error.message).toContain('Restore it');
    }
  });

  it('TP-55 says nothing and throws nothing for a status it allows', () => {
    for (const status of EDITABLE_PROGRAMME_STATUSES) {
      expect(() => {
        assertProgrammeEditable(status);
      }, status).not.toThrow();
    }
  });

  // The two lists together are every status, so a fifth one added to the schema lands in exactly
  // one of them rather than being silently editable by falling through a filter.
  it('TP-55 accounts for every status, as editable or not', () => {
    const refused = PROGRAMME_STATUSES.filter((status) => !isEditableProgramme(status));

    expect([...EDITABLE_PROGRAMME_STATUSES, ...refused].sort()).toEqual([...PROGRAMME_STATUSES].sort());
    expect(refused).toEqual(['archived']);
  });
});

describe('TP-59 the table of status moves', () => {
  // The same guard `booking.spec.ts` has carried since `TP-370`, one table over: a transition
  // table that names a status the database does not have is a rule nothing can ever satisfy,
  // and a status missing from the table is one no command can move a programme out of.
  it('TP-59 has a row for every status, naming only real statuses', () => {
    expect(Object.keys(PROGRAMME_MOVES).sort()).toEqual([...PROGRAMME_STATUSES].sort());

    for (const [from, targets] of Object.entries(PROGRAMME_MOVES)) {
      for (const to of targets) {
        expect(PROGRAMME_STATUSES, `${from} -> ${to}`).toContain(to);
      }
    }
  });

  it('TP-59 never lets a status move to itself', () => {
    // Re-publishing a published programme is a real thing and it is *not* this: it writes a new
    // revision and an audit row, so the command that does it says so rather than asking the
    // table. Putting it in the table would make "archive an already archived programme" legal
    // too, which is somebody pressing a button twice.
    for (const status of PROGRAMME_STATUSES) {
      expect(canMoveProgramme(status, status), status).toBe(false);
    }
  });

  describe.each([
    ['draft', 'scheduled'],
    ['draft', 'published'],
    ['draft', 'archived'],
    ['scheduled', 'published'],
    ['scheduled', 'draft'],
    ['scheduled', 'archived'],
    ['published', 'scheduled'],
    ['published', 'archived'],
    ['archived', 'draft'],
  ] as const)('%s -> %s', (from, to) => {
    it('TP-59 is allowed', () => {
      expect(canMoveProgramme(from, to)).toBe(true);
      expect(() => {
        assertProgrammeMove(from, to);
      }).not.toThrow();
    });
  });

  describe.each([
    // A live programme is withdrawn, not un-drafted: `UC-S09` owns that and it has a customer
    // to answer for, so there is no quiet route back to `draft`.
    ['published', 'draft'],
    // An archived programme passes the checklist again before it is on a public page.
    ['archived', 'published'],
    ['archived', 'scheduled'],
  ] as const)('%s -> %s', (from, to) => {
    it('TP-59 is refused, naming both statuses', () => {
      expect(canMoveProgramme(from, to)).toBe(false);

      try {
        assertProgrammeMove(from, to);
        expect.unreachable(`${from} -> ${to} must be refused`);
      } catch (error) {
        expect(isDomainError(error)).toBe(true);
        if (!isDomainError(error)) return;

        expect(error.code).toBe('PROGRAMME_STATE_INVALID');
        expect(error.message).toContain(from);
        expect(error.message).toContain(to);
      }
    });
  });
});
