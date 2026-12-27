-- TP-78: a waitlist offer holds the seats it names, and the email's booking link is what claims
-- them. The token is stored hashed, never in the clear, the same way customer_sessions stores a
-- session token: this row grants seats, so a leak of the table must not be a set of working links.
ALTER TABLE "waitlist_entries" ADD COLUMN "offer_token_hash" TEXT;

CREATE UNIQUE INDEX "waitlist_entries_offer_token_hash_key"
  ON "waitlist_entries"("offer_token_hash");

-- The sweep that lapses an offer reads every departure at once, so it cannot use
-- waitlist_entries_departure_id_status_created_at_idx, which leads with the departure.
CREATE INDEX "waitlist_entries_status_offer_expires_at_idx"
  ON "waitlist_entries"("status", "offer_expires_at");
