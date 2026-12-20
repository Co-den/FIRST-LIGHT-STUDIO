ALTER TYPE "public"."sub_status" ADD VALUE 'abandoned';--> statement-breakpoint
ALTER TYPE "public"."sub_status" ADD VALUE 'replaced';--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "period_start" timestamp;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "period_value_minor" integer;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "expected_amount_minor" integer;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "change_from_id" uuid;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "change_extra_days" integer;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "change_value_minor" integer;