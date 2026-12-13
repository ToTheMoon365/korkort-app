CREATE TABLE "app_update_assets" (
	"key" text PRIMARY KEY NOT NULL,
	"content_type" text NOT NULL,
	"content" "bytea" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_updates" (
	"id" uuid PRIMARY KEY NOT NULL,
	"runtime_version" text NOT NULL,
	"platform" text NOT NULL,
	"manifest" text NOT NULL,
	"signature" text NOT NULL,
	"store_schema" integer NOT NULL,
	"rollback_of" uuid,
	"created_at" timestamp with time zone NOT NULL,
	"requests" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX "app_updates_latest" ON "app_updates" USING btree ("runtime_version","platform","created_at");