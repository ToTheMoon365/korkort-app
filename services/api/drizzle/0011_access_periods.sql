ALTER TABLE "prices" DROP CONSTRAINT "prices_months";--> statement-breakpoint
-- Written by hand: nothing is sold for 6 months any more (D-203). An order keeps the period and the price it was made with.
DELETE FROM "prices" WHERE "months" = 6;--> statement-breakpoint
ALTER TABLE "prices" ADD CONSTRAINT "prices_months" CHECK ("prices"."months" IN (1, 3, 12));