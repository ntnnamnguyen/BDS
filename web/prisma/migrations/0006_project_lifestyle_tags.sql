-- Add customizable lifestyle & classification tags for projects
ALTER TABLE "projects" ADD COLUMN "tags" TEXT NOT NULL DEFAULT '[]';
