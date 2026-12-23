-- A bounce is a fact about an address, not about a booking (TP-53). `customers.email` is unique,
-- so this is the index behind "has this customer stopped receiving anything?".
CREATE INDEX "outbox_messages_to_email_status_idx" ON "outbox_messages"("to_email", "status");
