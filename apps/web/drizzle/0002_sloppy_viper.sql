ALTER TABLE "customers" ADD COLUMN "credit_limit_toman" integer;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "monthly_quota_toman" integer;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "credit_terms_fa" text;--> statement-breakpoint
ALTER TABLE "lots" ADD COLUMN "location_fa" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "carrier_fa" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "shipped_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "delivered_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "min_sale_price_toman" integer;--> statement-breakpoint
ALTER TABLE "supplier_offers" ADD COLUMN "verification_status" text DEFAULT 'pending' NOT NULL;