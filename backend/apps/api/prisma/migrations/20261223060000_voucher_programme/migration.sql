-- TP-46: a `programme`-scoped voucher can say which programme.
--
-- `voucher_scope` has had `programme` and `customer` since TP-88 and the table has never held a
-- column naming either, so a voucher scoped to one of them could not be checked at all. The seed
-- maps the prototype's `cruise` scope onto `programme`, which made `TP-NILE250` -- "$250 off the
-- Nile cruise" -- a $250 discount on every programme we sell.
--
-- `UC-B06`'s second acceptance criterion asks for a clear error on an out-of-scope code, so a
-- scope that names nothing leaves a criterion with no case it could ever answer. This adds the
-- column `programme` needs; `customer` still names nothing and the domain refuses a voucher
-- scoped that way rather than quietly honouring it (D52).
--
-- Nullable, because `all` must not carry one. ON DELETE CASCADE: a voucher for a programme that
-- has been deleted is a voucher for nothing.

ALTER TABLE "vouchers" ADD COLUMN "programme_id" UUID;

CREATE INDEX "vouchers_programme_id_idx" ON "vouchers"("programme_id");

ALTER TABLE "vouchers"
  ADD CONSTRAINT "vouchers_programme_id_fkey"
  FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
