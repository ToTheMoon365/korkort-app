CREATE SEQUENCE "public"."sync_changes" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "answer_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"package" text NOT NULL,
	"question_id" text NOT NULL,
	"question_version" integer NOT NULL,
	"release" integer NOT NULL,
	"answer" text NOT NULL,
	"correct" boolean NOT NULL,
	"session_id" text NOT NULL,
	"answered_at" bigint NOT NULL,
	"change" bigint DEFAULT nextval('sync_changes') NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"values" jsonb NOT NULL,
	"changed_at" bigint NOT NULL,
	"change" bigint DEFAULT nextval('sync_changes') NOT NULL
);
--> statement-breakpoint
ALTER TABLE "answer_events" ADD CONSTRAINT "answer_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "answer_events_by_user_and_change" ON "answer_events" USING btree ("user_id","change");