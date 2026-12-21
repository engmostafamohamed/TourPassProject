import { DomainError, isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { hashPassword } from '../../../../platform/crypto/index.js';
import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { SignInAttemptsService } from '../sign-in-attempts.service.js';
import { SignInCommand } from './sign-in.command.js';

type Row = { id: string; passwordHash: string; status: string } | null;

/**
 * What the command did to the attempt counter.
 *
 * The counter's own arithmetic is `domain/sign-in-window.spec.ts` and its table is
 * `customer-sign-in.int-spec.ts`; what belongs *here* is only the order the command calls it in,
 * which is the part a reader of this file can get wrong: guard before the lookup, record on
 * every refusal, clear on success.
 */
interface CounterCalls {
  guarded: string[];
  recorded: string[];
  cleared: string[];
}

function commandOver(
  row: Row,
  options: { locked?: boolean } = {},
): { command: SignInCommand; lastArgs: () => unknown; counter: CounterCalls } {
  let seen: unknown;
  const prisma = {
    customer: {
      findUnique: (args: unknown) => {
        seen = args;
        return Promise.resolve(row);
      },
    },
  } as unknown as PrismaService;

  const counter: CounterCalls = { guarded: [], recorded: [], cleared: [] };
  const attempts = {
    guard: (email: string) => {
      counter.guarded.push(email);
      return options.locked === true
        ? Promise.reject(
            new DomainError('RATE_LIMITED', 'Too many sign-in attempts for that address.', {
              retryAfterSeconds: 900,
            }),
          )
        : Promise.resolve();
    },
    recordFailure: (email: string) => {
      counter.recorded.push(email);
      return Promise.resolve();
    },
    clear: (email: string) => {
      counter.cleared.push(email);
      return Promise.resolve();
    },
  } as unknown as SignInAttemptsService;

  return { command: new SignInCommand(prisma, attempts), lastArgs: () => seen, counter };
}

/** The code it refused with, or a failure saying it did not refuse at all. */
async function refusalOf(command: SignInCommand, email: string, password: string): Promise<string> {
  try {
    await command.run({ email, password });
  } catch (error) {
    if (!isDomainError(error)) throw error;
    return error.code;
  }
  throw new Error('it signed somebody in');
}

const RIGHT = 'the nile is long';

describe('signing a customer in', () => {
  it('returns the customer for the right password on an active account (TP-48)', async () => {
    const { command } = commandOver({ id: 'c-1', passwordHash: await hashPassword(RIGHT), status: 'active' });

    expect(await command.run({ email: 'nour@example.com', password: RIGHT })).toEqual({ id: 'c-1' });
  });

  it('looks the address up in the one spelling the account is held under', async () => {
    const { command, lastArgs } = commandOver({
      id: 'c-1',
      passwordHash: await hashPassword(RIGHT),
      status: 'active',
    });

    await command.run({ email: '  Nour@Example.COM ', password: RIGHT });

    expect(lastArgs()).toMatchObject({ where: { email: 'nour@example.com' } });
  });
});

describe('what it refuses with, which is the same thing every time (TP-48)', () => {
  // UC-B09: "Given a wrong password, then the error is the same as for an unknown address."
  // Four reasons, one answer. A test per reason, because each is a separate branch that could
  // be made to say more than it should.

  it('refuses an unknown address with SIGN_IN_INVALID', async () => {
    const { command } = commandOver(null);
    expect(await refusalOf(command, 'nobody@example.com', RIGHT)).toBe('SIGN_IN_INVALID');
  });

  it('refuses the wrong password with SIGN_IN_INVALID', async () => {
    const { command } = commandOver({ id: 'c-1', passwordHash: await hashPassword(RIGHT), status: 'active' });
    expect(await refusalOf(command, 'nour@example.com', 'the nile is short')).toBe('SIGN_IN_INVALID');
  });

  it('refuses a seeded account that has no password yet, rather than erroring', async () => {
    // `seed.mts` writes '!' so the account exists and nobody can sign into it. argon2 throws on
    // a string that is not a PHC hash; a throw here would be a 500 on the sign-in form.
    const { command } = commandOver({ id: 'c-1', passwordHash: '!', status: 'active' });
    expect(await refusalOf(command, 'nour@example.com', RIGHT)).toBe('SIGN_IN_INVALID');
  });

  it('refuses a blocked account with the same code, even for the right password', async () => {
    // Not "your account is blocked": that is a sentence for a support reply, not for a form
    // anybody can type an address into.
    const { command } = commandOver({
      id: 'c-1',
      passwordHash: await hashPassword(RIGHT),
      status: 'blocked',
    });
    expect(await refusalOf(command, 'nour@example.com', RIGHT)).toBe('SIGN_IN_INVALID');
  });

  it('says nothing in the message either', async () => {
    const { command: unknown_ } = commandOver(null);
    const { command: wrong } = commandOver({
      id: 'c-1',
      passwordHash: await hashPassword(RIGHT),
      status: 'active',
    });

    const messages = await Promise.all(
      [
        unknown_.run({ email: 'nobody@example.com', password: RIGHT }),
        wrong.run({ email: 'nour@example.com', password: 'wrong' }),
      ].map((p) =>
        p.then(
          () => 'signed in',
          (e: Error) => e.message,
        ),
      ),
    );

    expect(messages[0]).toBe(messages[1]);
  });

  it('takes about as long for an unknown address as for a wrong password (TP-48)', async () => {
    // The other half of the same acceptance criterion: "and takes the same time to answer".
    // Returning early on an unknown address makes this form a way of asking which addresses
    // have booked a trip to Egypt, which is personal data before it is anything else.
    const { command: wrong } = commandOver({
      id: 'c-1',
      passwordHash: await hashPassword(RIGHT),
      status: 'active',
    });
    const { command: unknown_ } = commandOver(null);

    const wrongStart = performance.now();
    await refusalOf(wrong, 'nour@example.com', 'the nile is short');
    const wrongTook = performance.now() - wrongStart;

    const unknownStart = performance.now();
    await refusalOf(unknown_, 'nobody@example.com', 'the nile is short');
    const unknownTook = performance.now() - unknownStart;

    // Not a timing proof — a unit test on a shared runner cannot be one. It fails if the
    // `spendVerifyTime` call is ever deleted, which is the change that reopens the hole.
    expect(unknownTook).toBeGreaterThan(wrongTook / 4);
  });
});

describe('TP-93: counting the wrong answers (D19)', () => {
  it('asks the counter before it looks the address up', async () => {
    // The order matters: a locked address must be refused without a database read telling
    // anybody whether it exists.
    const { command, lastArgs, counter } = commandOver(null, { locked: true });

    expect(await refusalOf(command, 'Nour@Example.com', RIGHT)).toBe('RATE_LIMITED');
    expect(counter.guarded).toEqual(['nour@example.com']);
    expect(lastArgs(), 'it read the customers table anyway').toBeUndefined();
  });

  it('does not count a refused attempt, which is what makes D19’s window fixed', async () => {
    const { command, counter } = commandOver(null, { locked: true });

    await refusalOf(command, 'nour@example.com', RIGHT);

    // Recording here would push the release further away every time somebody tried again — a
    // growing lockout, which D19 chose against.
    expect(counter.recorded).toEqual([]);
  });

  it.each([
    ['an unknown address', null as Row, RIGHT],
    ['the wrong password', { id: 'c-1', passwordHash: 'set below', status: 'active' }, 'wrong'],
    ['an account with no password', { id: 'c-1', passwordHash: '!', status: 'active' }, RIGHT],
    ['a blocked account', { id: 'c-1', passwordHash: 'set below', status: 'blocked' }, RIGHT],
  ])('counts %s as a failure', async (_what, row, password) => {
    const filled =
      row === null
        ? null
        : {
            ...row,
            passwordHash: row.passwordHash === 'set below' ? await hashPassword(RIGHT) : row.passwordHash,
          };
    const { command, counter } = commandOver(filled);

    expect(await refusalOf(command, 'nour@example.com', password)).toBe('SIGN_IN_INVALID');
    expect(counter.recorded).toEqual(['nour@example.com']);
    expect(counter.cleared).toEqual([]);
  });

  it('clears the counter when somebody gets in', async () => {
    const { command, counter } = commandOver({
      id: 'c-1',
      passwordHash: await hashPassword(RIGHT),
      status: 'active',
    });

    await command.run({ email: 'nour@example.com', password: RIGHT });

    // D19: "the counter is cleared the moment a sign-in succeeds", so four mistakes followed by
    // the right password leave nothing behind.
    expect(counter.cleared).toEqual(['nour@example.com']);
    expect(counter.recorded).toEqual([]);
  });

  it('counts the normalised address, so two spellings are one person', async () => {
    const { command, counter } = commandOver(null);

    await refusalOf(command, '  NOUR@Example.COM ', RIGHT);

    expect(counter.recorded).toEqual(['nour@example.com']);
  });
});
