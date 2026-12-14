-- How long to allow for a visit, as the prototype writes it on every place card ("3 hrs").
-- Separate from opening_hours, which is when the gate is open ("08:00 - 17:00"): the two
-- answer different questions and the places section shows both.
ALTER TABLE "places" ADD COLUMN "visit_length" TEXT;
