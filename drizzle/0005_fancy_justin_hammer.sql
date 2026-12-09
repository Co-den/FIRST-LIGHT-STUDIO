ALTER TABLE "series" ADD COLUMN "age_rating" text DEFAULT 'all' NOT NULL;--> statement-breakpoint
ALTER TABLE "series" ADD COLUMN "scripture_refs" jsonb DEFAULT '[]'::jsonb NOT NULL;