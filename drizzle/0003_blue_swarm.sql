CREATE TABLE "daily_visitors" (
	"day" date NOT NULL,
	"hash" text NOT NULL,
	"views" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "daily_visitors_day_hash_pk" PRIMARY KEY("day","hash")
);
--> statement-breakpoint
CREATE TABLE "site_stats" (
	"day" date NOT NULL,
	"kind" text NOT NULL,
	"key" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "site_stats_day_kind_key_pk" PRIMARY KEY("day","kind","key")
);
