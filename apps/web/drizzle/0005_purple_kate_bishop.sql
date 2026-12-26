ALTER TABLE "order_items" ADD COLUMN "tier_min_qty" integer;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "description_fa" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "size_fa" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "season_fa" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "order_step" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "wholesale_enabled" boolean DEFAULT true NOT NULL;