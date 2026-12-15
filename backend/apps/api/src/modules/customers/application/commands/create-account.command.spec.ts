import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { verifyPassword } from '../../../../platform/crypto/index.js';
import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import { CreateAccountCommand, type NewAccount } from './create-account.command.js';

/**
 * A unique-constraint failure, in the shape Prisma 7 actually raises it.
 *
 * **Read off a running PostgreSQL, not invented.** The first version of this test built
 * `{ code: 'P2002', meta: { target: ['email'] } }` — the shape the old query engine used — and
 * it passed while a duplicate email answered 500 on the real API. Prisma 7 goes through a driver
 * adapter, and the adapter reports the database's own constraint name in a nested
 * `driverAdapterError` instead; `meta.target` is not there at all.
 */
const uniqueViolation = (index: string): Error =>
  Object.assign(new Error('Unique constraint failed'), {
    code: 'P2002',
    meta: {
      driverAdapterError: {
        name: 'DriverAdapterError',
        cause: {
          originalCode: '23505',
          originalMessage: `duplicate key value violates unique constraint "${index}"`,
          kind: 'UniqueConstraintViolation',
          constraint: { index },
          table: 'customers',
        },
      },
      modelName: 'Customer',
    },
  });

function commandOver(failWith?: Error): {
  command: CreateAccountCommand;
  saved: () => Record<string, unknown> | undefined;
  calls: () => number;
} {
  let data: Record<string, unknown> | undefined;
  let calls = 0;

  const prisma = {
    customer: {
      create: (args: { data: Record<string, unknown> }) => {
        calls += 1;
        data = args.data;
        if (failWith) return Promise.reject(failWith);
        return Promise.resolve({
          id: 'c-1',
          email: args.data['email'],
          firstName: args.data['firstName'],
          lastName: args.data['lastName'],
        });
      },
    },
  } as unknown as PrismaService;

  return { command: new CreateAccountCommand(prisma), saved: () => data, calls: () => calls };
}

const ACCOUNT: NewAccount = {
  email: 'Nour@Example.com',
  password: 'the nile is long',
  firstName: 'Nour',
  lastName: 'Hassan',
  phone: '+201001234567',
};

/** The code it refused with, or a failure saying it did not refuse. */
async function refusalOf(command: CreateAccountCommand, account: NewAccount): Promise<string> {
  try {
    await command.run(account);
  } catch (error) {
    if (!isDomainError(error)) throw error;
    return error.code;
  }
  throw new Error('the account was created');
}

describe('creating a customer account (TP-424)', () => {
  it('returns the new customer', async () => {
    const { command } = commandOver();
    expect(await command.run(ACCOUNT)).toEqual({
      id: 'c-1',
      email: 'nour@example.com',
      firstName: 'Nour',
      lastName: 'Hassan',
    });
  });

  it('stores the address in one spelling, so signing in later finds it', async () => {
    const { command, saved } = commandOver();
    await command.run(ACCOUNT);
    expect(saved()?.['email']).toBe('nour@example.com');
  });

  it('stores a hash and never the password', async () => {
    const { command, saved } = commandOver();
    await command.run(ACCOUNT);

    const hash = saved()?.['passwordHash'] as string;
    expect(hash).not.toContain('nile');
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(hash, ACCOUNT.password)).toBe(true);
  });

  it('trims the name a form left spaces around', async () => {
    const { command, saved } = commandOver();
    await command.run({ ...ACCOUNT, firstName: ' Nour ', lastName: ' Hassan ' });
    expect(saved()).toMatchObject({ firstName: 'Nour', lastName: 'Hassan' });
  });

  it('stores no phone at all rather than an empty one', async () => {
    // `Customer.phone` is unique, so two accounts saved with '' would collide on the second.
    const { command, saved } = commandOver();
    await command.run({ ...ACCOUNT, phone: '  ' });
    expect(saved()?.['phone']).toBeNull();
  });
});

describe('the password rule, before anything is saved (TP-424)', () => {
  // UC-B15: "Given a password under eight characters, then it is refused before anything is
  // saved." The second half is what `calls()` is checking.
  it('refuses seven characters and writes nothing', async () => {
    const { command, calls } = commandOver();
    expect(await refusalOf(command, { ...ACCOUNT, password: '1234567' })).toBe('VALIDATION_FAILED');
    expect(calls()).toBe(0);
  });

  it('accepts eight', async () => {
    const { command, calls } = commandOver();
    await command.run({ ...ACCOUNT, password: '12345678' });
    expect(calls()).toBe(1);
  });
});

describe('the WhatsApp consent (TP-424)', () => {
  // UC-B15: "it starts unticked and records when and where it was given (Law 151 of 2020)."
  it('is false when nothing was said, and carries no date or source', async () => {
    const { command, saved } = commandOver();
    await command.run(ACCOUNT);

    expect(saved()?.['consent']).toEqual({
      create: { whatsappOptIn: false, optInAt: null, optInSource: null },
    });
  });

  it('records when and where it was given', async () => {
    const { command, saved } = commandOver();
    await command.run({ ...ACCOUNT, whatsappOptIn: true, consentSource: 'booking/confirm' });

    const consent = (saved()?.['consent'] as { create: Record<string, unknown> }).create;
    expect(consent['whatsappOptIn']).toBe(true);
    expect(consent['optInSource']).toBe('booking/confirm');
    expect(consent['optInAt']).toBeInstanceOf(Date);
  });
});

describe('an address or a number that is already taken (TP-424)', () => {
  it('answers EMAIL_TAKEN, so the client can offer to sign in instead', async () => {
    const { command } = commandOver(uniqueViolation('customers_email_key'));
    expect(await refusalOf(command, ACCOUNT)).toBe('EMAIL_TAKEN');
  });

  it('answers PHONE_TAKEN for the number', async () => {
    const { command } = commandOver(uniqueViolation('customers_phone_key'));
    expect(await refusalOf(command, ACCOUNT)).toBe('PHONE_TAKEN');
  });

  it('rethrows any other failure rather than guessing at it', async () => {
    // An unexpected unique index answered as EMAIL_TAKEN would send someone to sign in with an
    // address that has no account, and they would have no way of finding that out.
    const { command } = commandOver(uniqueViolation('customers_referred_by_agent_id_key'));
    await expect(command.run(ACCOUNT)).rejects.toThrow('Unique constraint failed');

    const { command: broken } = commandOver(new Error('the database is on fire'));
    await expect(broken.run(ACCOUNT)).rejects.toThrow('the database is on fire');
  });
});
