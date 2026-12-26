ALTER TABLE "product_media" ADD COLUMN "variant_id" uuid;--> statement-breakpoint
ALTER TABLE "product_media" ADD COLUMN "is_catalog_hero" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "catalog_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "catalog_template" text DEFAULT 'classic' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "catalog_updated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "product_media" ADD CONSTRAINT "product_media_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE set null ON UPDATE no action;