ALTER TABLE "carts" ADD COLUMN "checkout" jsonb;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "provider_order_id" text;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_providerOrderId_unique" UNIQUE("provider_order_id");