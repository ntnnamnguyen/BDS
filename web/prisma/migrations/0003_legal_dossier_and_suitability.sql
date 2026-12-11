-- Add structured 6-milestone legal dossier column to projects (nullable for backward compatibility)
ALTER TABLE "projects" ADD COLUMN "legal_dossier" JSONB;
