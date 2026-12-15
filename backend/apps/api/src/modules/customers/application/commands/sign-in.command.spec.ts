import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { hashPassword } from '../../../../platform/crypto/index.js';
import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import { SignInCommand } from './sign-in.command.js';

type Row = { id: string; passwordHash: string; status: string } | null;

function commandOver(row: Row): { command: SignInCommand; lastArgs: () => unknown } {
  let seen: unknown;
  const prisma = {
    customer: {
      findUnique: (args: unknown) => {
        seen = args;
        return Promise.resolve(row);
      },
    },
  } as unknown as PrismaService;

  return { command: new SignInCommand(prisma), lastArgs: () => seen };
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
