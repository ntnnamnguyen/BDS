-- Media DAM 3-layer schema extension: semantic metadata on Media + many-to-many media_links table.
-- SQLite/D1 notes:
--   - JSON defaults use single-quoted '[]' (never unquoted []).
--   - ALTER TABLE ... ADD COLUMN requires a constant default value (no CURRENT_TIMESTAMP).
--   - media_links.slot is non-null TEXT DEFAULT '' because SQLite treats multiple NULLs as distinct in UNIQUE constraints.

ALTER TABLE "Media" ADD COLUMN "asset_kind" TEXT NOT NULL DEFAULT 'EDITORIAL';
ALTER TABLE "Media" ADD COLUMN "title" TEXT;
ALTER TABLE "Media" ADD COLUMN "alt_text" TEXT;
ALTER TABLE "Media" ADD COLUMN "caption" TEXT;
ALTER TABLE "Media" ADD COLUMN "ai_summary" TEXT;
ALTER TABLE "Media" ADD COLUMN "ai_tags" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Media" ADD COLUMN "search_text" TEXT;
ALTER TABLE "Media" ADD COLUMN "ai_status" TEXT NOT NULL DEFAULT 'PENDING';
ALTER TABLE "Media" ADD COLUMN "captured_at" TEXT;
ALTER TABLE "Media" ADD COLUMN "source_credit" TEXT;
ALTER TABLE "Media" ADD COLUMN "sha256" TEXT;
ALTER TABLE "Media" ADD COLUMN "preview_public_id" TEXT;
ALTER TABLE "Media" ADD COLUMN "updated_at" DATETIME NOT NULL DEFAULT '1970-01-01T00:00:00.000Z';

UPDATE "Media" SET "updated_at" = "createdAt";

CREATE INDEX IF NOT EXISTS "Media_asset_kind_createdAt_idx"
    ON "Media"("asset_kind", "createdAt");

CREATE INDEX IF NOT EXISTS "Media_ai_status_createdAt_idx"
    ON "Media"("ai_status", "createdAt");

CREATE INDEX IF NOT EXISTS "Media_sha256_idx"
    ON "Media"("sha256");

CREATE INDEX IF NOT EXISTS "Media_status_createdAt_idx"
    ON "Media"("status", "createdAt");

CREATE TABLE IF NOT EXISTS "media_links" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "media_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "link_role" TEXT NOT NULL,
    "slot" TEXT NOT NULL DEFAULT '',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "media_links_media_id_fkey"
        FOREIGN KEY ("media_id") REFERENCES "Media" ("id")
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "media_links_media_id_entity_type_entity_id_link_role_slot_key"
    ON "media_links"("media_id", "entity_type", "entity_id", "link_role", "slot");

CREATE INDEX IF NOT EXISTS "media_links_entity_type_entity_id_link_role_idx"
    ON "media_links"("entity_type", "entity_id", "link_role");

CREATE INDEX IF NOT EXISTS "media_links_media_id_link_role_idx"
    ON "media_links"("media_id", "link_role");
