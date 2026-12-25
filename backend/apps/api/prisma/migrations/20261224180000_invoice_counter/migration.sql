-- TP-371: the counter a yearly invoice number comes from, and somewhere to put the port's answer.
--
-- `D31 §3`: "the yearly sequence number comes from a counter row locked in the same transaction
-- (a sequence derived from a count of rows produces gaps and duplicates under concurrency)", and
-- "if ETA submission applies, it becomes an adapter plus the returned UUID stored on the invoice
-- — not a rewrite". `submission_id` is where that UUID goes, so the day a real adapter arrives
-- no table changes.
--
-- The partial unique index is the rule "one invoice per booking", which the prototype states in
-- `invoice-kit.js`'s own header. It has to be partial: a credit note carries the same
-- `booking_id`, and a plain unique index would refuse the first refund.

CREATE TABLE "invoice_counters" (
    "series" VARCHAR(8) NOT NULL,
    "year" INTEGER NOT NULL,
    "last_number" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "invoice_counters_pkey" PRIMARY KEY ("series","year")
);

ALTER TABLE "invoices" ADD COLUMN "submission_id" TEXT;
ALTER TABLE "invoices" ADD COLUMN "submitted_at" TIMESTAMPTZ(3);

CREATE INDEX "invoices_submitted_at_idx" ON "invoices"("submitted_at");

CREATE UNIQUE INDEX "invoices_one_per_booking_idx" ON "invoices"("booking_id") WHERE "kind" = 'invoice';
