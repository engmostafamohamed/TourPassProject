import { describe, expect, it } from 'vitest';

import { actorsOn, filtersFrom, searchFrom, type AuditPage } from './api';
import { dayOf } from './cairo-day';

/**
 * `UC-S23` criterion 1: the filters, as the address carries them.
 *
 * The whole screen is a function of its URL, so this is where the screen's real logic lives: what
 * the address means, what goes back into it, and how a Cairo day becomes the two instants the
 * endpoint takes. The fetch itself is generated from the contract and is tested in integration.
 */

const search = (query: string) => filtersFrom(new URLSearchParams(query));

describe('TP-75: filtersFrom', () => {
  it('reads each filter the endpoint accepts', () => {
    expect(
      search('actorType=staff&actorId=abc&action=staff.invite&entity=staff&entityId=xyz&limit=20'),
    ).toEqual({
      actorType: 'staff',
      actorId: 'abc',
      action: 'staff.invite',
      entity: 'staff',
      entityId: 'xyz',
      limit: 20,
    });
  });

  it('drops a blank rather than sending it', () => {
    // `?entity=` is a filter for the empty string, which the server refuses as a malformed
    // entity — so a reader who clears a box would be shown an error instead of the whole log.
    expect(search('entity=&action=%20%20')).toEqual({});
  });

  it('ignores a limit that is not a number, instead of asking for NaN rows', () => {
    expect(search('limit=lots')).toEqual({});
  });

  it('turns a day into the Cairo day it means, at both ends', () => {
    // Winter: Egypt is +02:00, so the day starts at 22:00 the evening before in UTC.
    expect(search('fromDay=2026-12-03&toDay=2026-12-05')).toEqual({
      from: '2026-12-03T00:00:00.000+02:00',
      to: '2026-12-05T23:59:59.999+02:00',
    });
  });

  it('reads the offset rather than writing it down, so summer time is right too', () => {
    // Summer time came back to Egypt in 2023, so July is +03:00. A hard-coded offset would be
    // right for half the year and quietly miss an hour of rows for the other half (`D12`).
    expect(search('fromDay=2026-07-03')).toEqual({ from: '2026-07-03T00:00:00.000+03:00' });
  });

  it('keeps an instant already in the address, so a shared link keeps its window', () => {
    expect(search('from=2026-12-03T09:15:00.000Z&fromDay=2026-12-05')).toEqual({
      from: '2026-12-03T09:15:00.000Z',
    });
  });

  it('ignores a day that is not a date', () => {
    expect(search('fromDay=the-third')).toEqual({});
  });
});

describe('TP-75: searchFrom', () => {
  it('writes every filter it was given', () => {
    expect(searchFrom({ action: 'staff.invite', limit: 20 })).toBe('action=staff.invite&limit=20');
  });

  it('writes nothing for a filter that is not set', () => {
    expect(searchFrom({ action: undefined, entity: '' })).toBe('');
  });

  it('round-trips, which is what makes a shared link mean the same thing', () => {
    const filters = { action: 'staff.invite', from: '2026-12-03T00:00:00.000+02:00' };

    expect(search(searchFrom(filters))).toEqual(filters);
  });
});

describe('TP-75: dayOf', () => {
  it('gives the Cairo day an instant falls on', () => {
    // 21:30 UTC on the 2nd is already 23:30 on the 2nd in Cairo…
    expect(dayOf('2026-12-02T21:30:00.000Z')).toBe('2026-12-02');
    // …and 22:30 UTC is the 3rd, which is the two hours a UTC reading would get wrong.
    expect(dayOf('2026-12-02T22:30:00.000Z')).toBe('2026-12-03');
  });

  it('gives nothing for nothing, because a date input holds a day or an empty string', () => {
    expect(dayOf(undefined)).toBe('');
    expect(dayOf('whenever')).toBe('');
  });
});

describe('TP-75: actorsOn', () => {
  const page = (rows: AuditPage['rows']): AuditPage => ({ rows, nextCursor: null });
  const row = (actorId: string | null, actorName: string | null): AuditPage['rows'][number] => ({
    id: `019396aa-0000-7000-8000-00000000000${actorId ?? '0'}`,
    actorType: actorId === null ? 'system' : 'staff',
    actorId,
    actorName,
    action: 'staff.invite',
    entity: 'staff',
    entityId: null,
    before: null,
    after: null,
    ip: null,
    createdAt: '2026-12-29T08:30:00.000Z',
  });

  it('names each actor once, in the order they appear', () => {
    expect(actorsOn(page([row('1', 'Nadia'), row('2', 'Omar'), row('1', 'Nadia')]))).toEqual([
      { id: '1', name: 'Nadia' },
      { id: '2', name: 'Omar' },
    ]);
  });

  it('leaves out a job and a deleted account, neither of which can be chosen', () => {
    expect(actorsOn(page([row(null, null), row('3', null)]))).toEqual([]);
  });
});
