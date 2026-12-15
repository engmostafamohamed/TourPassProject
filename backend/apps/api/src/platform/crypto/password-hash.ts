import { randomBytes } from 'node:crypto';

import { hash, hashSync, verify } from '@node-rs/argon2';

/**
 * Turning a password into something the database may hold, and checking one against it.
 *
 * Argon2id, with the package's own defaults — `m=19456, t=2, p=1`, which is the floor OWASP
 * recommends. The parameters are written into the hash itself (`$argon2id$v=19$m=19456,…`), so
 * raising them later re-hashes nobody: an old hash still verifies with the cost it was made at,
 * and a new one is made at the new cost.
 *
 * It lives in `platform/` rather than in a module because two modules need it — a customer has
 * a password (D38) and so does a staff member — and a rule that exists twice is a rule that
 * will disagree with itself. What counts as an *acceptable* password is a different question
 * and a business one, so that stays in the module: `modules/customers/domain/password.ts`.
 */

/** Argon2id, at the package's default cost. Returns the whole PHC string, salt included. */
export const hashPassword = (plain: string): Promise<string> => hash(plain);

/**
 * True when this password made this hash.
 *
 * **False, never a throw, for a hash argon2 cannot read.** The seed writes `'!'` as the password
 * of every account it creates — deliberately, so a seeded account exists but cannot be signed
 * into until its owner sets a password — and `'!'` is not a PHC string. Letting that reach the
 * caller would turn "this account has no password yet" into a 500.
 */
export async function verifyPassword(hashed: string, plain: string): Promise<boolean> {
  try {
    return await verify(hashed, plain);
  } catch {
    return false;
  }
}

/**
 * A hash of something nobody will ever type.
 *
 * `UC-B09`: *"Given a wrong password, then the error is the same as for an unknown address, and
 * takes the same time to answer."* The error is easy — one code for both. The time is the part
 * that needs this: without it, an unknown address returns in a millisecond and a known one takes
 * the ~50ms argon2 costs, and anyone can read the difference. That turns the sign-in form into a
 * list of which email addresses have accounts, which is personal data under Law 151 of 2020
 * before it is anything else.
 *
 * So an unknown address is verified against this instead, and the answer thrown away.
 *
 * Hashed once, at import, from 32 random bytes: there is no plaintext to leak because nothing
 * ever knew it, and it cannot be the same across two deploys. It costs one hash at boot.
 */
const NO_SUCH_ACCOUNT = hashSync(randomBytes(32).toString('base64url'));

/** Spends what a real check would have spent, and always answers false. */
export async function spendVerifyTime(plain: string): Promise<false> {
  await verifyPassword(NO_SUCH_ACCOUNT, plain);
  return false;
}
