CREATE TABLE "daily_metrics" (
	"day" date PRIMARY KEY NOT NULL,
	"new_accounts" integer NOT NULL,
	"daily_active" integer NOT NULL,
	"weekly_active" integer NOT NULL,
	"monthly_active" integer NOT NULL,
	"active_free" integer NOT NULL,
	"purchases" integer NOT NULL,
	"paying" integer NOT NULL,
	"cohort" integer NOT NULL,
	"converted" integer NOT NULL,
	"computed_at" timestamp with time zone NOT NULL
);
