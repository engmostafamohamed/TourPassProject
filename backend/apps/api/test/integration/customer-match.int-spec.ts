import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { FindCustomerByContactQuery } from '../../src/modules/customers/index.js';
import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B04`'s third acceptance criterion (`TP-44`, test `TP-268`).
 *
 * *"Given an email or phone that matches an existing customer, the booking is attached to that
 * customer and no duplicate is created."* Attaching is `TP-41`'s job inside the booking
 * transaction; this is the half that answers **who**, and it is the half that can be wrong in a
 * way nothing notices.
 *
 * **Asked of the provider, not of an endpoint, because there is deliberately no endpoint.** A
 * visitor who could ask "does this email have an account" could ask it about anybody's — it is
 * an account-enumeration oracle, and a public booking form would be a free one. `app.get` reaches
 * the real provider out of the real module graph.
 *
 * The reason it has to be a real database: the match turns on **two unique columns and one
 * normalisation agreeing**. `TP-48`'s register stores a phone in E.164 (`+201001234567`) and the
 * booking form asks for the prototype's bare `01001234567`. Both halves are internally consistent,
 * so a fake Prisma would have passed either way and this criterion would never have fired in
 * production and never failed a test.
 */

const run = Date.now().toString(36);
const email = (name: string): string => `tp44.${name}.${run}@example.invalid`;

/**
 * Unique per run: `Customer.phone` is unique, so a re-run must not collide with the last.
 *
 * **Eight digits, not seven.** An Egyptian mobile is ten digits after the country code —
 * `10` plus eight — and the first draft of this file used seven, making a number that is not an
 * Egyptian mobile at all. Four tests failed, and they were right to: the fixture was wrong, not
 * the rule. The E.164 one passed anyway, because `normalizePhone` keeps a number it cannot place
 * rather than mangling it, which is the behaviour it should have.
 */
const phoneSuffix = String(Date.now()).slice(-8);
const E164 = `+2010${phoneSuffix}`;
const LOCAL = `010${phoneSuffix}`;

let api: TestApi;
let find: FindCustomerByContactQuery;
let customerId: string;

beforeAll(async () => {
  api = await startApi();
  find = api.get(FindCustomerByContactQuery);

  const customer = await api.prisma.customer.create({
    data: {
      email: email('registered'),
      firstName: 'Nour',
      lastName: 'Hassan',
      phone: E164,
      // The seed writes this for all 25 customers on purpose: there is no password until
      // somebody sets one, and this test never signs in.
      passwordHash: '!',
    },
    select: { id: true },
  });

  customerId = customer.id;
});

afterAll(async () => {
  if (customerId) await api.prisma.customer.delete({ where: { id: customerId } });
  await api.close();
});

describe('TP-44 finding the customer behind a booking', () => {
  it('TP-44 finds them by the address they registered with', async () => {
    const match = await find.run({ email: email('registered') });

    expect(match).toMatchObject({ id: customerId, matchedOn: 'email', firstName: 'Nour' });
  });

  it('TP-44 finds them however the address was capitalised', async () => {
    // `Customer.email` is unique and PostgreSQL compares text case-sensitively, so without
    // `normalizeEmail` this is a second person.
    const match = await find.run({ email: email('registered').toUpperCase() });

    expect(match?.id).toBe(customerId);
  });

  it('TP-44 finds them by the local form of the number they registered in E.164', async () => {
    // The one this whole file exists for. The account holds +2010…; the booking form asks for
    // 010…. Without the normalisation these are two numbers and the criterion silently never
    // fires.
    const match = await find.run({ email: email('somebody-else'), phone: LOCAL });

    expect(match).toMatchObject({ id: customerId, matchedOn: 'phone' });
  });

  it.each([
    ['the local form', () => LOCAL],
    ['E.164', () => E164],
    ['with spaces', () => `010 ${phoneSuffix.slice(0, 4)} ${phoneSuffix.slice(4)}`],
    ['without the leading zero', () => `10${phoneSuffix}`],
    ['the old international prefix', () => `0020 10 ${phoneSuffix}`],
  ])('TP-44 finds them by the number written as %s', async (_name, value) => {
    const match = await find.run({ email: email('somebody-else'), phone: value() });

    expect(match?.id).toBe(customerId);
  });

  it('TP-44 prefers the address when the two point at different people', async () => {
    // The address is what a person signs in with, so it is the stronger claim.
    const match = await find.run({ email: email('registered'), phone: '+447700900123' });

    expect(match).toMatchObject({ id: customerId, matchedOn: 'email' });
  });

  it('TP-44 finds nobody for a visitor who has never booked', async () => {
    const match = await find.run({ email: email('new-person'), phone: '+447700900999' });

    expect(match).toBeNull();
  });

  it('TP-44 finds nobody when no number was given and the address is new', async () => {
    expect(await find.run({ email: email('new-person') })).toBeNull();
    expect(await find.run({ email: email('new-person'), phone: null })).toBeNull();
  });
});
