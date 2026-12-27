-- UC-B13: what a cancellation leaves behind.
--
-- Three nullable columns and an enum. Nullable rather than defaulted, because null means
-- "nobody has cancelled this booking" and 0 means "the policy gave nothing back" — criterion 3
-- asks that the refusal be saved, so the two must be told apart.
--
-- `expire-hold.command.ts` has said since TP-76 that UC-B13 would want `cancelled_at`; every
-- booking cancelled by that job before today therefore has none, and backfilling one would be
-- this migration inventing a time nobody recorded.

CREATE TYPE "cancellation_refund_reason" AS ENUM ('free_window', 'tier', 'nothing_paid', 'window_closed');

ALTER TABLE "bookings"
  ADD COLUMN "cancelled_at"  TIMESTAMPTZ(3),
  ADD COLUMN "refund_reason" "cancellation_refund_reason",
  ADD COLUMN "refund_minor"  INTEGER;

-- A refund is its own `payments` row, so it needs to name the payment it gives back.
--
-- Without the link the chain is unreadable in both directions: nothing says which transaction a
-- credit note corrects, and nothing can work out how much of a payment has already gone back —
-- which is what `allocateRefund` reads to stop the same money being refunded twice. RESTRICT by
-- default, like every other reference to a payment: a payment that has been refunded is not a
-- row anybody may delete.

ALTER TABLE "payments" ADD COLUMN "refund_for_id" UUID;

ALTER TABLE "payments"
  ADD CONSTRAINT "payments_refund_for_id_fkey"
  FOREIGN KEY ("refund_for_id") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "payments_refund_for_id_idx" ON "payments"("refund_for_id");
