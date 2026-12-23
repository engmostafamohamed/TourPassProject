-- CreateEnum
CREATE TYPE "outbox_status" AS ENUM ('pending', 'sent', 'failed', 'bounced');

-- CreateEnum
CREATE TYPE "outbox_template" AS ENUM ('booking_confirmed', 'payment_receipt', 'balance_due', 'sign_in_link', 'seat_available', 'hold_expired');

-- CreateEnum
CREATE TYPE "outbox_subject_kind" AS ENUM ('booking', 'customer', 'waitlist_entry');

-- CreateTable
CREATE TABLE "outbox_messages" (
    "id" UUID NOT NULL,
    "template" "outbox_template" NOT NULL,
    "to_email" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "payload" JSONB NOT NULL DEFAULT '{}',
    "status" "outbox_status" NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "next_try_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMPTZ(3),
    "provider_message_id" TEXT,
    "last_error" TEXT,
    "subject_kind" "outbox_subject_kind",
    "subject_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "outbox_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "outbox_messages_provider_message_id_key" ON "outbox_messages"("provider_message_id");

-- CreateIndex
CREATE INDEX "outbox_messages_status_next_try_at_idx" ON "outbox_messages"("status", "next_try_at");

-- CreateIndex
CREATE INDEX "outbox_messages_subject_kind_subject_id_idx" ON "outbox_messages"("subject_kind", "subject_id");
