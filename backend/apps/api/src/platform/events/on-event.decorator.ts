import { type DomainEventName, eventQueue } from '@tourpass/shared';

import { Job } from '../jobs/job.decorator.js';

/**
 * Marks a method as a handler for an event.
 *
 * It is `@Job` on the event's queue and nothing more — a handler and a sweep are the same thing
 * to pg-boss, and the retry, the backoff and the dead letter come from the queue either way.
 * The separate name exists because the two mean different things to a reader: a sweep is work
 * this product asks for on a schedule, an event handler is a reaction to something that already
 * happened somewhere else.
 *
 * Typing the name as `DomainEventName` is the point of having the catalogue: a handler for an
 * event nobody declares does not compile, so a misspelling cannot become a queue that is never
 * fed.
 */
export const OnEvent = (name: DomainEventName): MethodDecorator => Job(eventQueue(name));
