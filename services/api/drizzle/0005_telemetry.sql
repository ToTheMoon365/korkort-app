CREATE TABLE "app_sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"analytics_id" uuid,
	"started_at" timestamp with time zone NOT NULL,
	"app_version" text NOT NULL,
	"platform" text NOT NULL,
	"os_version" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crash_reports" (
	"id" uuid PRIMARY KEY NOT NULL,
	"session_id" uuid NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"fatal" boolean NOT NULL,
	"app_version" text NOT NULL,
	"platform" text NOT NULL,
	"os_version" text NOT NULL,
	"error_name" text NOT NULL,
	"message" text NOT NULL,
	"stack" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app_sessions" ADD CONSTRAINT "app_sessions_analytics_id_users_analytics_id_fk" FOREIGN KEY ("analytics_id") REFERENCES "public"."users"("analytics_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "app_sessions_by_start" ON "app_sessions" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "crash_reports_by_time" ON "crash_reports" USING btree ("occurred_at");--> statement-breakpoint
CREATE INDEX "crash_reports_by_session" ON "crash_reports" USING btree ("session_id");