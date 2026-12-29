import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { ProgrammeStatus as PrismaProgrammeStatus } from '../../../generated/prisma/enums.js';
import {
  assertProgrammeEditable,
  EDITABLE_PROGRAMME_STATUSES,
  INITIAL_PROGRAMME_STATUS,
  isEditableProgramme,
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
