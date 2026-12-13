-- Add product type classification, numeric budget filter bounds, and field photo timestamp
ALTER TABLE "projects" ADD COLUMN "product_type" TEXT NOT NULL DEFAULT 'APARTMENT';
ALTER TABLE "projects" ADD COLUMN "min_price_billion" REAL;
ALTER TABLE "projects" ADD COLUMN "max_price_billion" REAL;
ALTER TABLE "projects" ADD COLUMN "photo_taken_at" TEXT;

CREATE INDEX IF NOT EXISTS "projects_status_product_type_idx" ON "projects" ("status", "product_type");
