-- Create versioned project sales policies table (idempotent for init-local-d1.mjs)

CREATE TABLE IF NOT EXISTS "project_sales_policies" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "project_id" TEXT NOT NULL,
    "version_code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "effective_from" DATETIME,
    "effective_to" DATETIME,
    "source_document_url" TEXT,
    "source_document_name" TEXT,
    "note" TEXT,
    "schemes" JSONB NOT NULL DEFAULT '[]',
    "default_params" JSONB,
    "created_by" TEXT,
    "updated_by" TEXT,
    "published_at" DATETIME,
    "archived_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "project_sales_policies_project_id_fkey"
      FOREIGN KEY ("project_id") REFERENCES "projects" ("id")
      ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "project_sales_policies_project_id_version_code_key"
    ON "project_sales_policies" ("project_id", "version_code");

CREATE INDEX IF NOT EXISTS "project_sales_policies_project_id_status_idx"
    ON "project_sales_policies" ("project_id", "status");
