CREATE TABLE "appeals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"review_id" uuid NOT NULL,
	"chapter_id" uuid NOT NULL,
	"submitted_by" uuid NOT NULL,
	"message" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"decided_by" uuid,
	"decided_at" timestamp,
	"response" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "publishers" ADD COLUMN "approval_status" text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "publishers" ADD COLUMN "approval_note" text;--> statement-breakpoint
ALTER TABLE "publishers" ADD COLUMN "approval_decided_at" timestamp;--> statement-breakpoint
ALTER TABLE "publishers" ADD COLUMN "country" text;--> statement-breakpoint
ALTER TABLE "publishers" ADD COLUMN "portfolio_url" text;--> statement-breakpoint
ALTER TABLE "publishers" ADD COLUMN "adult_confirmed_at" timestamp;--> statement-breakpoint
ALTER TABLE "series" ADD COLUMN "content_warnings" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "series" ADD COLUMN "ai_status" text DEFAULT 'undeclared' NOT NULL;--> statement-breakpoint
ALTER TABLE "series" ADD COLUMN "ai_use" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "series" ADD COLUMN "ai_note" text;--> statement-breakpoint
ALTER TABLE "appeals" ADD CONSTRAINT "appeals_review_id_chapter_reviews_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."chapter_reviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appeals" ADD CONSTRAINT "appeals_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appeals" ADD CONSTRAINT "appeals_submitted_by_users_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appeals" ADD CONSTRAINT "appeals_decided_by_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "appeals_review_uq" ON "appeals" USING btree ("review_id");--> statement-breakpoint
CREATE INDEX "appeals_status_idx" ON "appeals" USING btree ("status");
--> statement-breakpoint
UPDATE "publishers" SET "approval_status" = 'approved';
