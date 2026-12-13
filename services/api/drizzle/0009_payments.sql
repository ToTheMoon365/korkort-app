CREATE TABLE "checkout_tokens" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid,
	"product" text NOT NULL,
	"packages" text[] NOT NULL,
	"months" integer NOT NULL,
	"amount" integer NOT NULL,
	"vat" integer NOT NULL,
	"currency" text NOT NULL,
	"status" text NOT NULL,
	"payment_id" text,
	"mode" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"paid_at" timestamp with time zone,
	CONSTRAINT "orders_payment_id_unique" UNIQUE("payment_id")
);
--> statement-breakpoint
CREATE TABLE "prices" (
	"product" text NOT NULL,
	"months" integer NOT NULL,
	"amount" integer NOT NULL,
	"currency" text NOT NULL,
	"changed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "prices_product_months_pk" PRIMARY KEY("product","months"),
	CONSTRAINT "prices_months" CHECK ("prices"."months" IN (3, 6, 12)),
	CONSTRAINT "prices_amount" CHECK ("prices"."amount" > 0)
);
--> statement-breakpoint
ALTER TABLE "entitlements" ADD COLUMN "order_id" uuid;--> statement-breakpoint
-- Written by hand: an existing entitlement starts when it was created.
ALTER TABLE "entitlements" ADD COLUMN "starts_at" timestamp with time zone;--> statement-breakpoint
UPDATE "entitlements" SET "starts_at" = "created_at";--> statement-breakpoint
ALTER TABLE "entitlements" ALTER COLUMN "starts_at" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "checkout_tokens" ADD CONSTRAINT "checkout_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "checkout_tokens_by_user" ON "checkout_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "orders_by_user" ON "orders" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "entitlements" ADD CONSTRAINT "entitlements_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "entitlements_by_order" ON "entitlements" USING btree ("order_id","package");