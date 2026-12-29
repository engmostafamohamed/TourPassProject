-- TP-54 (UC-S01), criterion 2: "the account locks and the owner is alerted".
--
-- The alert is an outbox row (D36), and an outbox row says what it is about so the admin can show
-- it beside the thing it concerns. Until now that was a booking, a customer or a waitlist entry; a
-- locked staff account is none of the three, and filing it under `customer` would be a lie in the
-- one column that exists to answer "what is this message about".
--
-- Its own migration rather than part of 20261229090000, because that one is already applied and
-- Prisma checksums an applied migration: editing it is drift, not a change.
ALTER TYPE "outbox_subject_kind" ADD VALUE 'staff';
