-- Add nullable editorial evidence fields without inventing or backfilling data.
-- Existing published projects remain readable; the application marks incomplete
-- records noindex and blocks future publish actions until the gate is satisfied.
ALTER TABLE "projects"
ADD COLUMN "legal_source_url" TEXT,
ADD COLUMN "legal_checked_at" TIMESTAMP(3),
ADD COLUMN "price_as_of" TIMESTAMP(3),
ADD COLUMN "yield_assumptions" TEXT,
ADD COLUMN "analyst_name" TEXT,
ADD COLUMN "reviewer_name" TEXT,
ADD COLUMN "commercial_disclosure" TEXT,
ADD COLUMN "image_rights_confirmed" BOOLEAN NOT NULL DEFAULT false;
