-- TP-97: the column defaults agree with the domain's.
--
-- `mode` was `dates`, which generates no departure at all, so a schedule row created without
-- naming a mode published a programme with no date on it and nothing saying why. `max_pax` was
-- 16 while every code path with no row at all falls back to 12 (`groupLimitsOf`), so the same
-- programme sold a different largest booking depending on whether its row existed.
--
-- Only the defaults change. No existing row is touched: all twelve name every field (`seed.mts`),
-- and rewriting a schedule somebody set by hand would be this migration deciding their programme.

ALTER TABLE "schedules" ALTER COLUMN "mode" SET DEFAULT 'weekly';
ALTER TABLE "schedules" ALTER COLUMN "max_pax" SET DEFAULT 12;
