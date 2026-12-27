-- Add 3-tier operational status to poi_landmarks and backfill existing planned/under-construction POIs

ALTER TABLE "poi_landmarks" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'OPERATIONAL';

CREATE INDEX IF NOT EXISTS "poi_landmarks_status_idx" ON "poi_landmarks" ("status");

UPDATE "poi_landmarks"
SET "status" = 'UNDER_CONSTRUCTION'
WHERE "note" LIKE '[Đang thi công]%'
   OR "note" LIKE '[Đang hoàn thiện]%'
   OR "note" LIKE '[Đang triển khai]%';

UPDATE "poi_landmarks"
SET "status" = 'PLANNED'
WHERE "note" LIKE '[Quy hoạch]%'
   OR "note" LIKE '[Chuẩn bị triển khai]%';
