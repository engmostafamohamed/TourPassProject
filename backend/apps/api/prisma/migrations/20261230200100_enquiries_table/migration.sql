-- TP-40 (UC-W08), the table itself. Its own migration because the one before it adds two enum
-- values, and PostgreSQL refuses to use a value added in the same transaction that added it.
CREATE TABLE "enquiries" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "programme_id" UUID,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "ip" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enquiries_pkey" PRIMARY KEY ("id")
);

-- What the rate limit reads: this address, inside the window.
CREATE INDEX "enquiries_email_created_at_idx" ON "enquiries"("email", "created_at");
-- What a person reads: the newest first.
CREATE INDEX "enquiries_created_at_idx" ON "enquiries"("created_at");
CREATE INDEX "enquiries_programme_id_idx" ON "enquiries"("programme_id");

-- SET NULL and not CASCADE: a programme that is deleted does not unsay what was asked about it.
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_programme_id_fkey"
    FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
