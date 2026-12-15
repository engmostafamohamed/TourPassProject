import { describe, expect, it } from 'vitest';

import { hashPassword, spendVerifyTime, verifyPassword } from './password-hash.js';

describe('hashPassword', () => {
  it('produces an argon2id hash carrying its own cost', async () => {
    const hashed = await hashPassword('correct horse battery staple');
    // The algorithm and the parameters are inside the string, which is how an old hash goes on
    // verifying after the cost is raised.
    expect(hashed).toMatch(/^\$argon2id\$v=19\$m=\d+,t=\d+,p=\d+\$/);
  });

  it('salts, so the same password twice is two different hashes', async () => {
    const [first, second] = await Promise.all([hashPassword('same'), hashPassword('same')]);
    expect(first).not.toBe(second);
    // And both still verify, which is the point of the salt being inside the hash.
    expect(await verifyPassword(first, 'same')).toBe(true);
    expect(await verifyPassword(second, 'same')).toBe(true);
  });
});

describe('verifyPassword', () => {
  it('accepts the password that made the hash', async () => {
    const hashed = await hashPassword('Nefertari-1279');
    expect(await verifyPassword(hashed, 'Nefertari-1279')).toBe(true);
  });

  it('refuses any other password, including one letter off', async () => {
    const hashed = await hashPassword('Nefertari-1279');
    expect(await verifyPassword(hashed, 'Nefertari-1278')).toBe(false);
    expect(await verifyPassword(hashed, '')).toBe(false);
  });

  it("answers false for the seed's placeholder instead of throwing", async () => {
    // `src/seed/seed.mts` writes '!' for every account it creates, so that the account exists
    // and nobody can sign into it. It is not a PHC string; argon2 throws on it. A throw here
    // would be a 500 on a sign-in form, which is how a developer learns the wrong lesson.
    expect(await verifyPassword('!', 'anything at all')).toBe(false);
  });

  it('answers false for a hash from somewhere else entirely', async () => {
    expect(await verifyPassword('$2b$10$abcdefghijklmnopqrstuv', 'anything')).toBe(false);
  });
});

describe('spendVerifyTime', () => {
  it('always answers false', async () => {
    expect(await spendVerifyTime('anything')).toBe(false);
  });

  it('costs about what a real check costs', async () => {
    const hashed = await hashPassword('a real account');

    const realStart = performance.now();
    await verifyPassword(hashed, 'the wrong password');
    const real = performance.now() - realStart;

    const fakeStart = performance.now();
    await spendVerifyTime('the wrong password');
    const fake = performance.now() - fakeStart;

    // Not a timing proof — a unit test on a shared CI runner cannot be one. It is here to fail
    // if someone replaces the body with `return false`, which is the change that would quietly
    // turn the sign-in form back into a list of which addresses have accounts.
    expect(fake).toBeGreaterThan(real / 4);
  });
});
