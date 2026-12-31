-- The deposit percentage, the balance window and the reminder window become the company's
-- unless the programme sets its own (`UC-S05` criterion 3, `D72`).
--
-- Null means "the company's figure, whatever it is today" — the row in `settings` under
-- `deposit.pct`, `deposit.balanceDays` and `deposit.reminderDays`, which staff change without a
-- deploy. Before this every programme carried its own copy of the column default, so there was
-- nothing to override and raising the company deposit meant editing every programme by hand.
--
-- The column defaults go with the NOT NULL: a default would make a programme created by any path
-- but the admin carry an explicit figure again, which is the state this migration exists to end.
--
-- **No row is changed.** A programme whose terms were written explicitly keeps them, because a
-- migration that nulled them would be deciding somebody's programme for them — the same reason
-- `20261223003000_schedule_defaults` changed only its defaults. Development data is rewritten by
-- `pnpm db:seed`, which now stores null where the prototype has no value.
ALTER TABLE "programmes"
  ALTER COLUMN "deposit_pct" DROP NOT NULL,
  ALTER COLUMN "deposit_pct" DROP DEFAULT,
  ALTER COLUMN "balance_due_days" DROP NOT NULL,
  ALTER COLUMN "balance_due_days" DROP DEFAULT,
  ALTER COLUMN "reminder_days" DROP NOT NULL,
  ALTER COLUMN "reminder_days" DROP DEFAULT;
