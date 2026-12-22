import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * One shape for "which input was wrong", asked of the running API (`TP-454`, `D51`).
 *
 * **Every other test asserts its own refusal.** `customer-register` checks the password and the
 * taken address, `book-a-trip` checks the group ceiling, `stored-quote` checks a changed party —
 * and each one passed while the six of them answered six different shapes, because each was
 * written against the error in front of it. The claim this file makes is the one no single-case
 * test can: that a 422 from the validation pipe, a 422 from a domain rule and a 409 from a unique
 * index all carry **the same** `details.fields`, and that a client may therefore read one thing.
 *
 * It needs a database because a conflict is a unique index, and a unique index cannot be faked —
 * the fake that was tried in `TP-48` was wrong about which property Prisma 7 reports (`meta.target`
 * against `meta.driverAdapterError`), passed eight unit tests, and shipped a 500.
 *
 * It builds the accounts it refuses. An integration test may not read a seeded row: CI migrates an
 * empty database and never seeds it.
 */

const REGISTER = '/api/v1/client/auth/register';
const BOOKINGS = '/api/v1/website/bookings';

const run = Date.now().toString(36);
const email = (name: string): string => `tp454.${name}.${run}@example.invalid`;

/** Unique per run: `Customer.phone` is unique and a fixed number collides with the other files. */
const phone = (tail: string): string => `+2010${run.slice(-4).padStart(4, '0')}${tail}`;

interface FieldProblem {
  path: string;
  reason: string;
  message: string;
}

interface Problem {
  code: string;
  status: number;
  title: string;
  requestId: string;
  details?: { fields?: FieldProblem[] } & Record<string, unknown>;
}

let api: TestApi;

const made: string[] = [];

const account = (name: string, over: Record<string, unknown> = {}): Record<string, unknown> => {
  made.push(email(name));

  return {
    email: email(name),
    password: 'tourpass-454',
    firstName: 'Nour',
    lastName: 'Fahmy',
    ...over,
  };
};

const register = (
  browser: Browser,
  body: Record<string, unknown>,
): Promise<{ status: number; body: Problem }> =>
  browser
    .call<Problem>(REGISTER, { method: 'POST', body: JSON.stringify(body) })
    .then((reply) => ({ status: reply.status, body: reply.body }));

/**
 * The shape itself, asserted the same way for every refusal.
 *
 * Three non-empty strings and nothing else. `reason` is checked for being a stable-looking name
 * rather than a sentence, because a `reason` somebody wrote prose into is a `reason` no client can
 * branch on — which is the whole purpose of the field.
 */
function expectOneShape(problem: Problem): FieldProblem[] {
  expect(problem.details, `${problem.code} carries no details at all`).toBeDefined();
  const fields = problem.details?.fields;

  expect(Array.isArray(fields), `${problem.code} does not answer details.fields as a list`).toBe(true);
  expect(fields?.length).toBeGreaterThan(0);

  for (const field of fields ?? []) {
    expect(Object.keys(field).sort()).toEqual(['message', 'path', 'reason']);
    expect(field.path.length).toBeGreaterThan(0);
    expect(field.message.length).toBeGreaterThan(0);
    expect(field.reason).toMatch(/^[a-z][a-z0-9_]*$/);
  }

  return fields ?? [];
}

beforeAll(async () => {
  api = await startApi();
});

afterAll(async () => {
  await api.prisma.customerSession.deleteMany({ where: { customer: { email: { in: made } } } });
  await api.prisma.customer.deleteMany({ where: { email: { in: made } } });
  await api.close();
});

describe('TP-454 one shape for which field was wrong', () => {
  it('TP-454 answers it for a body the validation pipe refuses', async () => {
    const refused = await register(api.browser(), account('pipe', { email: 'not-an-address' }));

    expect(refused.status).toBe(422);
    expect(refused.body.code).toBe('VALIDATION_FAILED');
    expect(expectOneShape(refused.body)).toMatchObject([{ path: 'email' }]);
  });

  it('TP-454 names the same path whichever layer refuses', async () => {
    const refused = await register(api.browser(), account('short', { password: 'abc' }));

    expect(refused.status).toBe(422);
    // **`too_small` is zod's, not ours, and that is what this test found.** The DTO bounds the
    // password with the same constants `domain/password.ts` exports, so the pipe answers first and
    // `assertPasswordAllowed`'s `too_short` is never reached through this route — it is the
    // defence for a caller that does not come through this DTO, such as the account `D38` offers
    // at the end of a booking. Two layers, two reasons, **one path**, which is the whole point:
    // a form marks the password field and never has to know which of them refused.
    expect(expectOneShape(refused.body)).toEqual([
      { path: 'password', reason: 'too_small', message: 'At least 8 characters.' },
    ]);
  });

  it('TP-454 answers it for a conflict, as a list of one', async () => {
    const taken = account('conflict');
    expect((await register(api.browser(), taken)).status).toBe(201);

    const again = await register(api.browser(), { ...taken, firstName: 'Someone' });

    expect(again.status).toBe(409);
    expect(again.body.code).toBe('EMAIL_TAKEN');
    // A conflict is about exactly one field and used to say so with `details.field`, a bare
    // string. It is a list now, because a form that reads `fields` reads every refusal.
    expect(expectOneShape(again.body)).toEqual([
      { path: 'email', reason: 'taken', message: 'That email already has an account.' },
    ]);
  });

  it('TP-454 names the field a conflict is actually about', async () => {
    const number = phone('11');
    expect((await register(api.browser(), account('phone-first', { phone: number }))).status).toBe(201);

    const clash = await register(api.browser(), account('phone-second', { phone: number }));

    expect(clash.status).toBe(409);
    expect(clash.body.code).toBe('PHONE_TAKEN');
    expect(expectOneShape(clash.body)).toMatchObject([{ path: 'phone', reason: 'taken' }]);
  });

  it('TP-454 lists every field when more than one is wrong', async () => {
    // What makes `fields` worth being a list. The old `details.field` could only ever name one,
    // so a form fed two bad inputs marked one of them and left the other looking accepted.
    const refused = await register(api.browser(), {
      email: 'not-an-address',
      password: 'tourpass-454',
      firstName: '',
      lastName: 'Fahmy',
    });

    expect(refused.status).toBe(422);
    const fields = expectOneShape(refused.body);

    expect(fields.length).toBeGreaterThan(1);
    expect(fields.map((field) => field.path)).toEqual(['email', 'firstName']);
  });

  it('TP-454 answers it for a rule only the domain can check', async () => {
    // A party of one that lists two travellers. **No schema can see this** — each field is valid
    // on its own and it is the two together that disagree — so `partyProblem` is what refuses it,
    // and this is the case that proves a domain rule answers the same shape as the pipe.
    //
    // It needs no fixture: `partyProblem` runs before the programme is read, so the quote id is a
    // well-formed uuid that belongs to nothing and the booking never gets far enough to ask.
    const refused = await api.browser().call<Problem>(BOOKINGS, {
      method: 'POST',
      headers: { 'idempotency-key': `tp454-${run}-lead-0000` },
      body: JSON.stringify({
        quoteId: '0193f3b2-6c4a-7f10-9d2e-5a1b2c3d4e5f',
        programme: 'tp454-nothing',
        date: '2027-03-06',
        adults: 1,
        children: 0,
        infants: 0,
        singleRooms: 0,
        addons: [],
        lead: { fullName: 'Nour Fahmy', email: email('party'), phone: phone('22') },
        travellers: [
          { fullName: 'Nour Fahmy', ageGroup: 'adult' },
          { fullName: 'Mark Whitfield', ageGroup: 'adult' },
        ],
      }),
    });

    expect(refused.status).toBe(422);
    expect(refused.body.code).toBe('VALIDATION_FAILED');
    // The path reaches into the body rather than naming the half of it the rule lives in: the old
    // answer was `details.party: 'party_size_wrong'`, which told a form the reason twice and the
    // field never.
    expect(expectOneShape(refused.body)).toEqual([
      {
        path: 'travellers',
        reason: 'party_size_wrong',
        message: 'The list of travellers is not the size this booking asks for.',
      },
    ]);
  });

  it('TP-454 leaves the other details alone', async () => {
    // `fields` is the only place an input is named; a fact about the failure keeps its own key.
    // `requestId` and `code` are asserted here because this is the response a client reads, and
    // a shape change that quietly dropped one would pass every assertion above.
    const refused = await register(api.browser(), account('whole', { password: 'abc' }));

    expect(refused.body.requestId).toMatch(/\S/);
    expect(refused.body.status).toBe(422);
    expect(refused.body.title.length).toBeGreaterThan(0);
    expect(Object.keys(refused.body.details ?? {})).toEqual(['fields']);
  });
});
