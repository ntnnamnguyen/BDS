-- Create frozen project quote snapshots table (idempotent for init-local-d1.mjs)

CREATE TABLE IF NOT EXISTS "project_quote_snapshots" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "short_code" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "policy_version_id" TEXT,
    "policy_version_code" TEXT NOT NULL,
    "policy_title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "customer_name" TEXT,
    "unit_code" TEXT NOT NULL,
    "unit_type" TEXT,
    "area_net_sqm" REAL,
    "listed_price_with_vat" REAL NOT NULL,
    "price_before_vat_override" REAL,
    "selected_scheme_code" TEXT NOT NULL,
    "selected_ltv_percent" REAL,
    "opportunity_rate_percent" REAL NOT NULL DEFAULT 6,
    "floating_interest_rate_override" REAL,
    "loan_term_years_override" INTEGER,
    "loan_evaluation_mode" TEXT NOT NULL DEFAULT 'EARLY_PAYOFF',
    "reference_date" TEXT,
    "advisor_note" TEXT,
    "internal_note" TEXT,
    "frozen_scheme_json" JSONB NOT NULL,
    "computed_snapshot_json" JSONB NOT NULL,
    "expires_at" DATETIME,
    "revoked_at" DATETIME,
    "created_by_id" TEXT,
    "created_by_name" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "project_quote_snapshots_project_id_fkey"
      FOREIGN KEY ("project_id") REFERENCES "projects" ("id")
      ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "project_quote_snapshots_policy_version_id_fkey"
      FOREIGN KEY ("policy_version_id") REFERENCES "project_sales_policies" ("id")
      ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "project_quote_snapshots_short_code_key"
    ON "project_quote_snapshots" ("short_code");

CREATE INDEX IF NOT EXISTS "project_quote_snapshots_project_id_created_at_idx"
    ON "project_quote_snapshots" ("project_id", "created_at");

CREATE INDEX IF NOT EXISTS "project_quote_snapshots_status_created_at_idx"
    ON "project_quote_snapshots" ("status", "created_at");

CREATE INDEX IF NOT EXISTS "project_quote_snapshots_unit_code_idx"
    ON "project_quote_snapshots" ("unit_code");
