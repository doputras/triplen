CREATE TYPE "public"."collection_status" AS ENUM('draft', 'live');--> statement-breakpoint
CREATE TYPE "public"."material_kind" AS ENUM('fabric', 'trim', 'accessory');--> statement-breakpoint
CREATE TYPE "public"."material_reason" AS ENUM('purchase', 'production', 'adjustment', 'return');--> statement-breakpoint
CREATE TYPE "public"."material_unit" AS ENUM('m', 'pcs');--> statement-breakpoint
CREATE TYPE "public"."order_channel" AS ENUM('website', 'whatsapp', 'instagram', 'shopee', 'tokopedia', 'offline');--> statement-breakpoint
CREATE TYPE "public"."partner_kind" AS ENUM('tailor', 'supplier');--> statement-breakpoint
CREATE TYPE "public"."po_stage" AS ENUM('fabric', 'cutting', 'sewing', 'qc', 'done', 'cancelled');--> statement-breakpoint
CREATE TABLE "collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"number" text NOT NULL,
	"name" text NOT NULL,
	"eyebrow" text NOT NULL,
	"headline" text NOT NULL,
	"headline_accent" text,
	"blurb" text,
	"cta_label" text DEFAULT 'Lihat koleksi' NOT NULL,
	"image" text NOT NULL,
	"status" "collection_status" DEFAULT 'draft' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collections_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "material_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"material_id" uuid NOT NULL,
	"delta" numeric(12, 2) NOT NULL,
	"reason" "material_reason" NOT NULL,
	"unit_cost_idr" integer,
	"partner_id" uuid,
	"production_order_id" uuid,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "material_movements_delta_nonzero" CHECK ("material_movements"."delta" <> 0)
);
--> statement-breakpoint
CREATE TABLE "materials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"kind" "material_kind" NOT NULL,
	"unit" "material_unit" NOT NULL,
	"swatch" text,
	"on_hand" numeric(12, 2) DEFAULT 0 NOT NULL,
	"unit_cost_idr" integer DEFAULT 0 NOT NULL,
	"reorder_below" numeric(12, 2),
	"supplier_id" uuid,
	"note" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "materials_name_unique" UNIQUE("name"),
	CONSTRAINT "materials_on_hand_nonneg" CHECK ("materials"."on_hand" >= 0)
);
--> statement-breakpoint
CREATE TABLE "partners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "partner_kind" NOT NULL,
	"name" text NOT NULL,
	"contact_name" text,
	"whatsapp" text,
	"area" text,
	"note" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_materials" (
	"product_id" uuid NOT NULL,
	"material_id" uuid NOT NULL,
	"size" "size" NOT NULL,
	"quantity" numeric(10, 3) NOT NULL,
	"is_main" boolean DEFAULT false NOT NULL,
	CONSTRAINT "product_materials_product_id_material_id_size_pk" PRIMARY KEY("product_id","material_id","size"),
	CONSTRAINT "product_materials_qty_positive" CHECK ("product_materials"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "production_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" text NOT NULL,
	"product_id" uuid NOT NULL,
	"tailor_id" uuid NOT NULL,
	"quantities" jsonb NOT NULL,
	"stage" "po_stage" DEFAULT 'fabric' NOT NULL,
	"fee_per_piece_idr" integer,
	"due_date" date,
	"note" text,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "production_orders_number_unique" UNIQUE("number")
);
--> statement-breakpoint
CREATE TABLE "shipping_cache" (
	"key" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "courier" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "channel" "order_channel" DEFAULT 'website' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "destination_id" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "collection_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "weight_grams" integer DEFAULT 300 NOT NULL;--> statement-breakpoint
ALTER TABLE "material_movements" ADD CONSTRAINT "material_movements_material_id_materials_id_fk" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "material_movements" ADD CONSTRAINT "material_movements_partner_id_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "material_movements" ADD CONSTRAINT "material_movements_production_order_id_production_orders_id_fk" FOREIGN KEY ("production_order_id") REFERENCES "public"."production_orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "materials" ADD CONSTRAINT "materials_supplier_id_partners_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."partners"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_materials" ADD CONSTRAINT "product_materials_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_materials" ADD CONSTRAINT "product_materials_material_id_materials_id_fk" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_orders" ADD CONSTRAINT "production_orders_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_orders" ADD CONSTRAINT "production_orders_tailor_id_partners_id_fk" FOREIGN KEY ("tailor_id") REFERENCES "public"."partners"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "material_movements_material" ON "material_movements" USING btree ("material_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "partners_kind_name" ON "partners" USING btree ("kind","name");--> statement-breakpoint
CREATE UNIQUE INDEX "product_materials_one_main" ON "product_materials" USING btree ("product_id","size") WHERE "product_materials"."is_main";--> statement-breakpoint
CREATE INDEX "production_orders_stage" ON "production_orders" USING btree ("stage","created_at");--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_weight_range" CHECK ("products"."weight_grams" between 50 and 5000);