-- A customer now has a password. The account is created at the end of booking (D38);
-- the magic link the prototype also carried is not ported.
--
-- `login_tokens` stays, but it only carries a password-reset code now, so `email_link` becomes
-- `email_code` and `sms_otp` goes with it: SMS is not in the product (D36).

-- AlterEnum
BEGIN;
CREATE TYPE "login_token_channel_new" AS ENUM ('email_code', 'whatsapp_otp');
ALTER TABLE "login_tokens" ALTER COLUMN "channel" TYPE "login_token_channel_new" USING (
  CASE "channel"::text
    WHEN 'email_link' THEN 'email_code'
    WHEN 'sms_otp'    THEN 'email_code'
    ELSE "channel"::text
  END::"login_token_channel_new"
);
ALTER TYPE "login_token_channel" RENAME TO "login_token_channel_old";
ALTER TYPE "login_token_channel_new" RENAME TO "login_token_channel";
DROP TYPE "public"."login_token_channel_old";
COMMIT;

-- AlterTable
--
-- Added in two steps on purpose. A plain NOT NULL column fails on a table that already holds
-- rows, and seeded or imported customers predate passwords. They get a value no hash can ever
-- match, so the account exists but cannot be signed into until its owner sets a password
-- through the reset flow.
ALTER TABLE "customers" ADD COLUMN "password_hash" TEXT;
UPDATE "customers" SET "password_hash" = '!' WHERE "password_hash" IS NULL;
ALTER TABLE "customers" ALTER COLUMN "password_hash" SET NOT NULL;
