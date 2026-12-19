-- Add optional expected/actual handover time label for projects (e.g. "T8/2028", "Q4/2027")
ALTER TABLE "projects" ADD COLUMN "handover_time" TEXT;
