-- TP-54 (UC-S01): staff sign in with a password and then a 6-digit code.
--
-- Three changes, each for one acceptance criterion.

-- Criterion 1, "a 6-digit authenticator code is required before access": the password step
-- answers with a challenge rather than a session. It is a row and not a signed token because its
-- attempts have to be counted — six digits are a million possibilities and the clock window
-- forgives a step either way, so without a ceiling somebody holding the password keeps guessing.
CREATE TABLE "staff_sign_in_challenges" (
  "id" UUID NOT NULL,
  "staff_id" UUID NOT NULL,
  "token_hash" TEXT NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "used_at" TIMESTAMPTZ(3),
  "ip" TEXT,
  "user_agent" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "staff_sign_in_challenges_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "staff_sign_in_challenges_token_hash_key"
  ON "staff_sign_in_challenges"("token_hash");

CREATE INDEX "staff_sign_in_challenges_staff_id_idx"
  ON "staff_sign_in_challenges"("staff_id");

-- The sweep that deletes spent challenges reads by age across every staff member at once.
CREATE INDEX "staff_sign_in_challenges_expires_at_idx"
  ON "staff_sign_in_challenges"("expires_at");

ALTER TABLE "staff_sign_in_challenges"
  ADD CONSTRAINT "staff_sign_in_challenges_staff_id_fkey"
  FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Also criterion 1: the newest time step this person signed in with, so the same six digits
-- cannot be used twice inside their thirty seconds. Null until their first code.
ALTER TABLE "staff" ADD COLUMN "last_totp_step" INTEGER;

-- Criterion 2, "the account locks and the owner is alerted": the alert is an outbox row (D36), so
-- the template needs a name. The eighth, beside the seven TP-103 and TP-53 built.
ALTER TYPE "outbox_template" ADD VALUE 'staff_locked';
