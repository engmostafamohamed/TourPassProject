-- One waitlist entry per person per departure (UC-B07 criterion 3, TP-47).
--
-- The index is the authority, not a query: two identical submits a millisecond apart both read
-- "not waiting" and both insert. The command stores the email in one spelling, so this sees
-- `nour@example.com` whichever way the visitor typed it.
--
-- Safe on existing rows: the seed stores no waitlist entry at all, and the prototype's own
-- `pxWaitAdd` pushes without checking, so nothing has ever written a pair this would refuse.
CREATE UNIQUE INDEX "waitlist_entries_departure_id_email_key"
  ON "waitlist_entries" ("departure_id", "email");
