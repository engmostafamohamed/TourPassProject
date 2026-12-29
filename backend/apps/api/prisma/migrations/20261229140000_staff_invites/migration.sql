-- TP-72 (UC-S20), criterion 2: "given an invite, then the new staff member sets a password and
-- 2FA before first access".
--
-- Three changes, and each is the smallest one that makes the criterion true.
--
-- 1. A fourth staff status. An invited person has a row — they hold a role, they appear in the
--    list, and their address is already taken — but they cannot sign in, and `canSignIn` only
--    lets `active` through, so the refusal comes for free. Saying this with `disabled` would be
--    a lie in the one column that explains why somebody cannot get in, and `TP-72`'s own unlock
--    would then re-enable people who had never accepted.
--
-- 2. The invite itself, a row and not a signed token: it expires, it is one-time, and it can be
--    withdrawn. The same shape as `staff_sign_in_challenges` and `login_tokens`, for the same
--    reasons. `invited_by_id` is a plain relation and not a cascade — the record of who let
--    somebody in outlives the person who let them in.
--
-- 3. The ninth outbox template. An invite is an email, and an email is an outbox row (D36).
ALTER TYPE "staff_status" ADD VALUE 'invited';

ALTER TYPE "outbox_template" ADD VALUE 'staff_invite';

CREATE TABLE "staff_invites" (
    "id" UUID NOT NULL,
    "staff_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "invited_by_id" UUID,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "accepted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "staff_invites_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "staff_invites_token_hash_key" ON "staff_invites"("token_hash");
CREATE INDEX "staff_invites_staff_id_idx" ON "staff_invites"("staff_id");
CREATE INDEX "staff_invites_expires_at_idx" ON "staff_invites"("expires_at");

ALTER TABLE "staff_invites" ADD CONSTRAINT "staff_invites_staff_id_fkey"
    FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "staff_invites" ADD CONSTRAINT "staff_invites_invited_by_id_fkey"
    FOREIGN KEY ("invited_by_id") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
