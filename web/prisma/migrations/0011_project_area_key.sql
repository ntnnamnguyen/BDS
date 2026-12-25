-- Add optional normalized area key for Hanoi-wide project filtering (e.g. "tay_ho", "cau_giay", "dong_anh")
ALTER TABLE "projects" ADD COLUMN "area_key" TEXT;
CREATE INDEX IF NOT EXISTS "projects_status_area_key_idx" ON "projects"("status", "area_key");
