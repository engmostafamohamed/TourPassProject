-- UC-B16 (TP-425): resetting a forgotten password.
--
-- Two additions, each with one reason.
--
-- `login_tokens.attempts` is what makes a six-digit code safe. A million possibilities is a
-- ceiling an attacker reaches only if nothing stops them guessing, so the token is spent after
-- five wrong answers and asking for a new one is the way back. Defaulting to 0 is right for
-- every row that exists, which today is none.
--
-- `password_reset_code` is the template the code arrives in. `sign_in_link` is not it: that one
-- carries a URL and its copy says "use the button below", which is a magic link — a flow
-- `customers.prisma` says is deliberately not ported (`D38`), and which `TP-49` will have to
-- decide about rather than inherit by accident.
ALTER TABLE "login_tokens" ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0;

ALTER TYPE "outbox_template" ADD VALUE 'password_reset_code' AFTER 'sign_in_link';
