CREATE TABLE "coach_conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"package" text NOT NULL,
	"question_id" text NOT NULL,
	"last_message_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coach_months" (
	"month" text PRIMARY KEY NOT NULL,
	"cost" double precision NOT NULL,
	"warned_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "coach_question_counts" (
	"user_id" uuid NOT NULL,
	"day" date NOT NULL,
	"count" integer NOT NULL,
	CONSTRAINT "coach_question_counts_user_id_day_pk" PRIMARY KEY("user_id","day")
);
--> statement-breakpoint
CREATE TABLE "coach_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"daily_limit" integer NOT NULL,
	"monthly_cap" double precision NOT NULL,
	"changed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "coach_settings_one_row" CHECK ("coach_settings"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "coach_turns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"asked_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "coach_conversations" ADD CONSTRAINT "coach_conversations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_question_counts" ADD CONSTRAINT "coach_question_counts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_turns" ADD CONSTRAINT "coach_turns_conversation_id_coach_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."coach_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "coach_conversations_by_question" ON "coach_conversations" USING btree ("user_id","package","question_id");--> statement-breakpoint
CREATE INDEX "coach_conversations_by_last_message" ON "coach_conversations" USING btree ("last_message_at");--> statement-breakpoint
CREATE INDEX "coach_turns_by_conversation" ON "coach_turns" USING btree ("conversation_id","asked_at");