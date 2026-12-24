import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { SessionService } from '../../../../platform/auth/index.js';
import { hashPassword, spendVerifyTime, verifyPassword } from '../../../../platform/crypto/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { normalizeEmail } from '../../domain/email.js';
import { assertPasswordAllowed } from '../../domain/password.js';
import {
  RESET_CODES_PER_WINDOW,
  type ResetCodeState,
  type ResetToken,
  resetCodeState,
  resetLookupStart,
} from '../../domain/reset-code.js';

export interface ResetPasswordInput {
  email: string;
  code: string;
  password: string;
}

/**
 * Spending a code to set a new password (`UC-B16`'s last two criteria).
 *
 * **Every session is revoked, and that is the point of the whole story.** Somebody resetting a
 * password is often somebody who thinks another person has it; leaving that person's phone
 * signed in would make the reset theatre. `SessionService.revokeAllFor` has carried the comment
 * *"called when a password changes"* since `TP-95` with nothing calling it. This is the caller.
 *
 * **It does not sign them in.** The criterion does not ask for it, and a flow whose purpose is to
 * end every session should not end by starting one. The page sends them back to the form, where
 * the new password works.
 *
 * **Only a code that is right may be told why it is too late.** Criterion 4 asks for a clear
 * error on an expired or used code, and the order below is what makes that safe to give: the code
 * is verified *first*, and the reason — expired, already used, guessed at too often — is only
 * reached by somebody who typed the six digits that were emailed. Checking the state first would
 * have been simpler and would have leaked: a stranger typing `000000` at an address whose code
 * had lapsed would be told `expired`, which is an answer to *"has nour@example.com booked a trip
 * to Egypt?"* — the question `SignInCommand` spends an argon2 verification to refuse.
 *
 * Everything else answers one bare `RESET_CODE_INVALID` with no detail at all: an unknown
 * address, a blocked account, an address that never asked, and a wrong code are one sentence.
 */
@Injectable()
export class ResetPasswordCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
  ) {}

  async run(input: ResetPasswordInput, now: Date = new Date()): Promise<void> {
    // Before the code is spent: a password that would be refused anyway should not use up the
    // one code the customer has. `assertPasswordAllowed` names `password`, which is the field
    // the form has an input for (`D51`).
    assertPasswordAllowed(input.password);

    const email = normalizeEmail(input.email);

    const customer = await this.prisma.customer.findUnique({
      where: { email },
      select: { id: true, status: true },
    });

    if (!customer || customer.status !== 'active') {
      // Spend what verifying a code would have cost, then refuse exactly as a wrong code does.
      // Without this the reply *time* says whether the address has an account.
      await spendVerifyTime(input.code);
      throw invalidCode();
    }

    // Found by its customer and never by the hash of what was typed: the hash is argon2 and
    // therefore salted, which is the only thing that makes hashing six digits worth doing.
    //
    // **All of this window's codes, not only the newest.** A customer who asks twice and then
    // types the first email's code has done something ordinary, and matching only the newest
    // token would tell them "that code does not match" — true, unhelpful, and indistinguishable
    // from a typo. Matching the one they actually hold lets the answer be `already_used`, which
    // is criterion 4's clear error. The list is bounded by `RESET_CODES_PER_WINDOW`, so this is
    // at most three argon2 verifications on a route somebody reaches once.
    //
    // **`resetLookupStart` and not `resetWindowStart`**, which are two rules and were one number.
    // A code is recognised for an hour and works for fifteen minutes; a search window as short as
    // the code's own life drops the token at the instant it expires, so an expired code could
    // never be *told* it had expired. See `RESET_CODE_LOOKUP_MINUTES`.
    const tokens = await this.prisma.loginToken.findMany({
      where: {
        customerId: customer.id,
        channel: 'email_code',
        createdAt: { gt: resetLookupStart(now) },
      },
      orderBy: { createdAt: 'desc' },
      take: RESET_CODES_PER_WINDOW,
      select: { id: true, tokenHash: true, expiresAt: true, usedAt: true, attempts: true },
    });

    const matched = await firstMatching(tokens, input.code);

    if (!matched) {
      // Counted on every live token, because without knowing which one was being guessed at the
      // only safe assumption is the live one. A caller that keeps guessing runs it out rather
      // than getting free attempts; `increment` and not a read-then-write, so two guesses at
      // once count as two.
      await this.prisma.loginToken.updateMany({
        where: { id: { in: tokens.filter((t) => resetCodeState(t, now) === 'live').map((t) => t.id) } },
        data: { attempts: { increment: 1 } },
      });

      // Nothing matched, so nothing was verified and nothing took argon2's time. Spend it, or
      // the reply time says whether this address has a code waiting at all.
      if (tokens.length === 0) await spendVerifyTime(input.code);

      throw invalidCode();
    }

    // The code was right. From here the reason may be said out loud.
    const state = resetCodeState(matched, now);
    if (state !== 'live') throw tooLate(state);

    const token = matched;

    const passwordHash = await hashPassword(input.password);

    await this.prisma.$transaction(async (tx) => {
      await tx.customer.update({ where: { id: customer.id }, data: { passwordHash } });

      // Spent, in the same transaction as the password it changed: a code still live after a
      // successful reset is a second reset for whoever else can read the email.
      await tx.loginToken.update({ where: { id: token.id }, data: { usedAt: now } });
    });

    // After the transaction, not inside it. Revoking is an `UPDATE` over every session this
    // customer has, and holding those rows while the password is written makes two ordinary
    // operations wait on each other. A session revoked a moment late is a session that was valid
    // a moment ago; the password is already changed either way.
    await this.sessions.revokeAllFor('customer', customer.id);
  }
}

/**
 * The token this code belongs to, or `null` if it belongs to none of them.
 *
 * Sequential and not `Promise.all`: argon2 is deliberately expensive in memory, and three of them
 * at once on every wrong guess is a way to make the server do the attacker's work for them.
 */
async function firstMatching<T extends ResetToken & { tokenHash: string }>(
  tokens: readonly T[],
  code: string,
): Promise<T | null> {
  for (const token of tokens) {
    if (await verifyPassword(token.tokenHash, code)) return token;
  }

  return null;
}

/**
 * One refusal for everything that is not a right code on a live token.
 *
 * **No `details` at all**, which is what keeps it identical for an address with an account and
 * one without. The register has carried this code since the schema was written; `TP-425` is the
 * first thing to throw it.
 */
const invalidCode = (): DomainError =>
  new DomainError('RESET_CODE_INVALID', 'That code does not match a reset request for that address.');

/**
 * The same code, with the reason — reached only by somebody who typed the right six digits.
 *
 * `details.fields` is `D51`'s one shape, and `reason` rather than the sentence is what the page
 * matches on: `TP-39` made the interface Arabic, and English text cannot be matched against.
 */
function tooLate(state: ResetCodeState): DomainError {
  const [reason, title] =
    state === 'used'
      ? (['already_used', 'That code has already been used.'] as const)
      : state === 'burnt'
        ? (['too_many_attempts', 'That code was entered wrongly too many times.'] as const)
        : (['expired', 'That code has expired.'] as const);

  return new DomainError('RESET_CODE_INVALID', title, fieldProblem('code', reason, 'Ask for a new code.'));
}
