import { describe, expect, it } from 'vitest';

import {
  VoucherKind as PrismaVoucherKind,
  VoucherScope as PrismaVoucherScope,
} from '../../../generated/prisma/enums.js';
import { VOUCHER_KINDS, VOUCHER_SCOPES, voucherProblem, type VoucherRow } from './voucher.js';

const TODAY = '2026-12-23';
const CRUISE = '11111111-1111-4111-8111-111111111111';
const CAIRO = '22222222-2222-4222-8222-222222222222';

function voucher(over: Partial<VoucherRow> = {}): VoucherRow {
  return {
    code: 'TP-WELCOME10',
    kind: 'percent',
    value: 10,
    scope: 'all',
    programmeId: null,
    expiresOn: '2026-12-31',
    usageLimit: null,
    usedCount: 0,
    active: true,
    ...over,
  };
}

const asked = { today: TODAY, programmeId: CAIRO };

describe('TP-46 whether a voucher may be used', () => {
  it('says nothing is wrong with a live code', () => {
    expect(voucherProblem(voucher(), asked)).toBeNull();
  });

  // The guard `booking.spec.ts` puts on the status list and nothing had put here. `VoucherKind`
  // holds exactly what the database holds, so a third kind added to `promotions.prisma` -- a free
  // add-on, say -- fails this instead of being read as one of these two.
  it('holds exactly the kinds the database holds', () => {
    expect([...VOUCHER_KINDS].sort()).toEqual(Object.values(PrismaVoucherKind).sort());
  });

  it('holds exactly the scopes the database holds', () => {
    expect([...VOUCHER_SCOPES].sort()).toEqual(Object.values(PrismaVoucherScope).sort());
  });

  describe('switched off', () => {
    it('refuses an inactive code', () => {
      expect(voucherProblem(voucher({ active: false }), asked)).toBe('inactive');
    });
  });

  describe('the expiry day, which is inclusive', () => {
    it('is still good on the day it names', () => {
      expect(voucherProblem(voucher({ expiresOn: TODAY }), asked)).toBeNull();
    });

    it('is finished the day after', () => {
      expect(voucherProblem(voucher({ expiresOn: '2026-12-22' }), asked)).toBe('expired');
    });

    it('never expires without a date', () => {
      expect(voucherProblem(voucher({ expiresOn: null }), asked)).toBeNull();
    });
  });

  describe('the usage limit', () => {
    it('refuses a code that has had every use', () => {
      expect(voucherProblem(voucher({ usageLimit: 100, usedCount: 100 }), asked)).toBe('used_up');
    });

    it('refuses one that has had more than every use', () => {
      expect(voucherProblem(voucher({ usageLimit: 300, usedCount: 310 }), asked)).toBe('used_up');
    });

    it('allows the last use', () => {
      expect(voucherProblem(voucher({ usageLimit: 100, usedCount: 99 }), asked)).toBeNull();
    });

    // `limit: 0` is the prototype's "no limit" and the seed stores it as null. The seed used to
    // store the 0, which made `TP-WELCOME10` -- 214 uses and meant to be unlimited -- read as
    // used up the moment anything compared the two numbers.
    it('is unlimited when there is no limit, whatever has been used', () => {
      expect(voucherProblem(voucher({ usageLimit: null, usedCount: 214 }), asked)).toBeNull();
    });
  });

  describe('scope', () => {
    it('lets an all-programmes code onto any programme', () => {
      expect(voucherProblem(voucher({ scope: 'all' }), asked)).toBeNull();
    });

    it('lets a programme code onto its own programme', () => {
      const only = voucher({ scope: 'programme', programmeId: CRUISE });
      expect(voucherProblem(only, { today: TODAY, programmeId: CRUISE })).toBeNull();
    });

    it('refuses a programme code on another programme', () => {
      const only = voucher({ scope: 'programme', programmeId: CRUISE });
      expect(voucherProblem(only, asked)).toBe('wrong_programme');
    });

    // Both of these are configurations nothing can evaluate, and the answer must not be "applies
    // to everybody": that is how a voucher meant for one person discounts the whole catalogue.
    it('refuses a customer-scoped code, because no column says which customer', () => {
      expect(voucherProblem(voucher({ scope: 'customer' }), asked)).toBe('scope_not_supported');
    });

    it('refuses a programme-scoped code that names no programme', () => {
      const broken = voucher({ scope: 'programme', programmeId: null });
      expect(voucherProblem(broken, asked)).toBe('scope_not_supported');
    });
  });

  // The order is the rule: a dead code is reported dead, never as out of scope, because the
  // holder of a dead code told "this is for the Nile cruise" goes and books the cruise.
  describe('when several reasons apply at once', () => {
    it('reports inactive before expired and used up', () => {
      // TP-RAMADAN15 from the seed: switched off, expired in April, and 310 of 300 uses gone.
      const ramadan = voucher({ active: false, expiresOn: '2026-04-01', usageLimit: 300, usedCount: 310 });
      expect(voucherProblem(ramadan, asked)).toBe('inactive');
    });

    it('reports expired before used up', () => {
      const old = voucher({ expiresOn: '2026-04-01', usageLimit: 300, usedCount: 310 });
      expect(voucherProblem(old, asked)).toBe('expired');
    });

    it('reports used up before the wrong programme', () => {
      const spent = voucher({
        scope: 'programme',
        programmeId: CRUISE,
        usageLimit: 100,
        usedCount: 100,
      });
      expect(voucherProblem(spent, asked)).toBe('used_up');
    });
  });
});
