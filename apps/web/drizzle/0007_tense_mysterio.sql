ALTER TABLE "categories" ADD COLUMN "image_url" text;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "image_alt_fa" text;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "show_in_menu" boolean DEFAULT true NOT NULL;