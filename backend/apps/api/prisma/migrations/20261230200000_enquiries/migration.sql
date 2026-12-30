-- TP-40 (UC-W08): a visitor writes to the team from the contact form.
--
-- `enquiries` is the first table in `modules/messaging`, which is the other direction from
-- `notifications`: what a person said to us, rather than what we said to them. One table and not
-- the planned thread/message pair, because `UC-G05` ("answer messages in the inbox") is Post-MVP
-- and nothing can reply, assign or close one yet (D71).
--
-- The row is kept rather than only emailed for two reasons. The team's copy lives in a mailbox we
-- do not control, so an enquiry that was only ever an email cannot be found again or handed to
-- the inbox the day it is built. And criterion 3 — "many submissions from one address are
-- blocked" — needs memory that survives a restart and is shared by every instance (D19), so these
-- rows are that memory and there is no second counter to keep in step with them.
--
-- The enum values come first: `enquiry_received` is the tenth template and `enquiry` the fifth
-- subject kind, and PostgreSQL cannot use a value added in the same transaction that adds it —
-- which is why they are here and not in a later statement of this file.
ALTER TYPE "outbox_template" ADD VALUE 'enquiry_received';
ALTER TYPE "outbox_subject_kind" ADD VALUE 'enquiry';
