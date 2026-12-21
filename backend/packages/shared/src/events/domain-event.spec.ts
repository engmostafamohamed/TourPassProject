import { describe, expect, it } from 'vitest';

import {
  DOMAIN_EVENT_NAMES,
  type DomainEventName,
  type DomainEventPayloads,
  eventQueue,
} from './domain-event.js';

/**
 * The list and the type must not drift, in **both** directions.
 *
 * `TP-370` learned this with the booking and payment state machines: a declared list that copies
 * a type is the `TP-33` fault waiting to happen — a type that no longer describes the data, with
 * every check still green. There the pair was a domain list and a database enum; here it is a
 * runtime list and an interface.
 *
 * One direction is already enforced where the list is written: `satisfies readonly
 * DomainEventName[]` rejects a name that is not an event. The other direction is the one that
 * matters more — an event **added to the interface and forgotten in the list** would get no
 * queue created for it, so publishing it would fail at run time on a deployed server, which is
 * the worst place to find out. `Missing` below is `never` only while every event is listed, so
 * `tsc` refuses the forgotten one.
 */
type Missing = Exclude<DomainEventName, (typeof DOMAIN_EVENT_NAMES)[number]>;

describe('TP-92: the event catalogue', () => {
  it('lists every event the interface declares, checked by tsc rather than at run time', () => {
    // Reading this as `true` is the assertion: if an event were missing from the list, `Missing`
    // would be that name and the annotation below would not compile.
    const everyEventIsListed: [Missing] extends [never] ? true : false = true;

    expect(everyEventIsListed).toBe(true);
  });

  it('names no event twice, since a queue would then be created twice', () => {
    expect(new Set(DOMAIN_EVENT_NAMES).size).toBe(DOMAIN_EVENT_NAMES.length);
  });

  /**
   * There is deliberately no test that the names are past tense.
   *
   * It was written, as `/(ed|en)$/`, and it failed on `BookingHeld` — **"held" is past tense**,
   * and the regex was wrong, not the name. It would fail on `InvoicePaid`, `MessageSent` and
   * `BookingLost` for the same reason: English past tense is irregular and a regular expression
   * cannot know it. A check that is wrong about the thing it checks is worse than no check,
   * because the next person bends the name to satisfy it. The convention stays in the file's
   * doc comment, where a reader enforces it.
   */

  it('puts an event on its own queue, out of reach of a job of the same name', () => {
    expect(eventQueue('BookingConfirmed')).toBe('event.BookingConfirmed');
    expect(DOMAIN_EVENT_NAMES.map(eventQueue).every((q) => q.startsWith('event.'))).toBe(true);
  });

  it('carries identifiers a handler can re-read from, not a copy of the row', () => {
    // A compile-time statement of the rule in the file's own doc comment: every payload field is
    // an id, a reference, a timestamp as a string, or money as minor units + currency. Nothing
    // here is a nested row, so a handler cannot act on a stale copy of one.
    const held: DomainEventPayloads['BookingHeld'] = {
      bookingId: 'b1',
      reference: 'TP-EG11-3201',
      heldUntil: '2026-12-21T10:00:00.000Z',
    };

    expect(Object.values(held).every((value) => typeof value === 'string')).toBe(true);
  });
});
