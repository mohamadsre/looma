ALTER TABLE "discounts" ADD COLUMN "kind" text DEFAULT 'percent' NOT NULL;--> statement-breakpoint
ALTER TABLE "discounts" ADD COLUMN "amount_toman" integer;--> statement-breakpoint
ALTER TABLE "discounts" ADD COLUMN "min_subtotal_toman" integer;--> statement-breakpoint
ALTER TABLE "discounts" ADD COLUMN "max_uses" integer;--> statement-breakpoint
ALTER TABLE "discounts" ADD COLUMN "used_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "discounts" ADD COLUMN "max_uses_per_customer" integer;--> statement-breakpoint
ALTER TABLE "discounts" ADD COLUMN "note_fa" text;--> statement-breakpoint
ALTER TABLE "discounts" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "discount_code" text;