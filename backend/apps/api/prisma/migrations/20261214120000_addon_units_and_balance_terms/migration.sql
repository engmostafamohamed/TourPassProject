-- Two pricing inputs the schema had wrong, both found before the first quote was computed (D43).
--
-- 1. An add-on's unit says how its price is multiplied, and the prototype multiplies six ways.
--    This enum held four, so the seed folded `personday` onto `per_day` and `personnight` onto
--    `per_night` — which drops the per-person factor. 31 of the 116 add-ons were affected: every
--    hotel, cruise cabin, desert camp and meal plan, plus the travel insurance. A 4-star Cairo
--    room for two over three nights quoted $195 instead of $390.
--
-- 2. `balance_due_days` defaulted to 2 because `pxPricing` falls back to a literal 2 and never
--    reads `settings.balanceDays`, which says 14. Asking for the remaining 80% of a trip two
--    days before it starts is not a tour operator's terms.

-- AlterEnum
--
-- Swapped rather than extended with ADD VALUE: a value added inside a transaction cannot be used
-- until it commits, and the whole point here is to re-map the existing rows in the same step.
-- This is the pattern 20261209210000_customer_password already uses.
BEGIN;
CREATE TYPE "addon_unit_new" AS ENUM (
  'per_person',
  'per_group',
  'per_night',
  'per_day',
  'per_person_per_day',
  'per_person_per_night'
);

-- Every `per_night` row in this database came from the prototype's `personnight`: it has no
-- add-on priced by the night alone. `per_day` is the ambiguous one — five add-ons really are
-- charged by the day and one, the insurance, by the traveller per day — so that single row is
-- named rather than guessed at.
ALTER TABLE "addons" ALTER COLUMN "unit" TYPE "addon_unit_new" USING (
  CASE
    WHEN "unit"::text = 'per_night' THEN 'per_person_per_night'
    WHEN "unit"::text = 'per_day' AND "code" = 'insurance' THEN 'per_person_per_day'
    ELSE "unit"::text
  END::"addon_unit_new"
);

ALTER TYPE "addon_unit" RENAME TO "addon_unit_old";
ALTER TYPE "addon_unit_new" RENAME TO "addon_unit";
DROP TYPE "public"."addon_unit_old";
COMMIT;

-- AlterTable
ALTER TABLE "programmes" ALTER COLUMN "balance_due_days" SET DEFAULT 14;

-- The seed never sets this column, so every programme in the database is still carrying the old
-- default rather than a number a planner chose. There is no admin screen to choose one yet, so
-- there is nothing here to overwrite; once `TP-11` exists, a deliberate 2 must be left alone.
UPDATE "programmes" SET "balance_due_days" = 14 WHERE "balance_due_days" = 2;
