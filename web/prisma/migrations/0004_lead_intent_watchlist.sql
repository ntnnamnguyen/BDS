-- Add lead intent & watchlist topics for low-friction project tracking (Phase 04)
ALTER TABLE "leads" ADD COLUMN "intent" TEXT NOT NULL DEFAULT 'CONSULTATION';
ALTER TABLE "leads" ADD COLUMN "watchlist_topics" JSONB;
CREATE INDEX IF NOT EXISTS "leads_intent_created_at_idx" ON "leads"("intent", "created_at");
