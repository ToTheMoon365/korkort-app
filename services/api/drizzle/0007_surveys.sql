CREATE TABLE "stop_reasons" (
	"id" uuid PRIMARY KEY NOT NULL,
	"analytics_id" uuid,
	"occasion" text NOT NULL,
	"reasons" jsonb NOT NULL,
	"text" text NOT NULL,
	"given_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "survey_replies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"survey_id" uuid NOT NULL,
	"analytics_id" uuid,
	"answers" jsonb,
	"replied_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "surveys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"questions" jsonb NOT NULL,
	"accounts_opened_from" date,
	"accounts_opened_to" date,
	"ends_on" date NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"closed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "stop_reasons" ADD CONSTRAINT "stop_reasons_analytics_id_users_analytics_id_fk" FOREIGN KEY ("analytics_id") REFERENCES "public"."users"("analytics_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "survey_replies" ADD CONSTRAINT "survey_replies_survey_id_surveys_id_fk" FOREIGN KEY ("survey_id") REFERENCES "public"."surveys"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "survey_replies" ADD CONSTRAINT "survey_replies_analytics_id_users_analytics_id_fk" FOREIGN KEY ("analytics_id") REFERENCES "public"."users"("analytics_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "stop_reasons_by_time" ON "stop_reasons" USING btree ("given_at");--> statement-breakpoint
CREATE UNIQUE INDEX "survey_replies_once" ON "survey_replies" USING btree ("survey_id","analytics_id");--> statement-breakpoint
-- When an account is deleted, its survey replies and reasons for stopping
-- lose the analytics ID through the foreign keys, and these triggers empty
-- the learner's own words too (PD-016). The rest is then anonymous.
CREATE FUNCTION "survey_replies_forget_texts"() RETURNS trigger AS $$
BEGIN
  IF NEW.answers IS NOT NULL THEN
    NEW.answers := (
      SELECT coalesce(
        jsonb_agg(
          CASE WHEN jsonb_typeof(answer) = 'string' THEN 'null'::jsonb ELSE answer END
          ORDER BY position
        ),
        '[]'::jsonb
      )
      FROM jsonb_array_elements(NEW.answers) WITH ORDINALITY AS element(answer, position)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER "survey_replies_forget_texts"
  BEFORE UPDATE OF "analytics_id" ON "survey_replies"
  FOR EACH ROW WHEN (NEW.analytics_id IS NULL)
  EXECUTE FUNCTION "survey_replies_forget_texts"();--> statement-breakpoint
CREATE FUNCTION "stop_reasons_forget_text"() RETURNS trigger AS $$
BEGIN
  NEW.text := '';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER "stop_reasons_forget_text"
  BEFORE UPDATE OF "analytics_id" ON "stop_reasons"
  FOR EACH ROW WHEN (NEW.analytics_id IS NULL)
  EXECUTE FUNCTION "stop_reasons_forget_text"();
