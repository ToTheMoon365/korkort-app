CREATE TABLE "error_report_changes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_id" uuid NOT NULL,
	"state" text NOT NULL,
	"changed_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "error_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" text NOT NULL,
	"content_version" integer NOT NULL,
	"content_language" text NOT NULL,
	"category" text NOT NULL,
	"comment" text NOT NULL,
	"analytics_id" uuid,
	"reported_at" timestamp with time zone NOT NULL,
	"state" text DEFAULT 'new' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "official_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"test_date" date NOT NULL,
	"licence_category" text NOT NULL,
	"attempt" integer NOT NULL,
	"passed" boolean NOT NULL,
	"readiness" integer,
	"reported_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "analytics_id" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_analytics_id_unique" UNIQUE("analytics_id");--> statement-breakpoint
ALTER TABLE "error_report_changes" ADD CONSTRAINT "error_report_changes_report_id_error_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."error_reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "error_reports" ADD CONSTRAINT "error_reports_analytics_id_users_analytics_id_fk" FOREIGN KEY ("analytics_id") REFERENCES "public"."users"("analytics_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "official_results" ADD CONSTRAINT "official_results_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "error_report_changes_by_report" ON "error_report_changes" USING btree ("report_id","changed_at");--> statement-breakpoint
CREATE INDEX "error_reports_by_time" ON "error_reports" USING btree ("reported_at");--> statement-breakpoint
CREATE INDEX "official_results_by_user" ON "official_results" USING btree ("user_id");--> statement-breakpoint
-- When an account is deleted, its error reports lose the analytics ID through
-- the foreign key, and this trigger empties their comments too (PD-015).
CREATE FUNCTION "error_reports_forget_comment"() RETURNS trigger AS $$
BEGIN
  NEW.comment := '';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER "error_reports_forget_comment"
  BEFORE UPDATE OF "analytics_id" ON "error_reports"
  FOR EACH ROW WHEN (NEW.analytics_id IS NULL)
  EXECUTE FUNCTION "error_reports_forget_comment"();
