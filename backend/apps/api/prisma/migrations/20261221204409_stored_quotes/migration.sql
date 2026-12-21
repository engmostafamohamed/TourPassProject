-- CreateTable
CREATE TABLE "stored_quotes" (
    "id" UUID NOT NULL,
    "programme_id" UUID NOT NULL,
    "start_date" DATE,
    "request" JSONB NOT NULL,
    "quote" JSONB NOT NULL,
    "total_minor" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stored_quotes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stored_quotes_created_at_idx" ON "stored_quotes"("created_at");

-- AddForeignKey
ALTER TABLE "stored_quotes" ADD CONSTRAINT "stored_quotes_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
