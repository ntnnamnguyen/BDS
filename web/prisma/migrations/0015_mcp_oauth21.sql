-- OAuth 2.1 + PKCE (S256) tables for Internal Admin MCP Server (/api/mcp/internal)
-- Plaintext secrets, authorization codes, and tokens are never stored; only SHA-256 hex hashes.

CREATE TABLE IF NOT EXISTS "mcp_oauth_clients" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "client_id" TEXT NOT NULL UNIQUE,
    "client_secret_hash" TEXT,
    "client_name" TEXT NOT NULL,
    "auth_method" TEXT NOT NULL DEFAULT 'none',
    "redirect_uris" JSONB NOT NULL DEFAULT '[]',
    "is_dynamic" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" TEXT,
    "revoked_at" DATETIME,
    "last_used_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "mcp_oauth_clients_client_id_key"
    ON "mcp_oauth_clients"("client_id");

CREATE INDEX IF NOT EXISTS "mcp_oauth_clients_revoked_at_idx"
    ON "mcp_oauth_clients"("revoked_at");

CREATE TABLE IF NOT EXISTS "mcp_oauth_codes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code_hash" TEXT NOT NULL,
    "client_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "redirect_uri" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'mcp:draft',
    "resource" TEXT NOT NULL,
    "code_challenge" TEXT NOT NULL,
    "code_challenge_method" TEXT NOT NULL DEFAULT 'S256',
    "expires_at" DATETIME NOT NULL,
    "used_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mcp_oauth_codes_client_id_fkey"
        FOREIGN KEY ("client_id") REFERENCES "mcp_oauth_clients" ("client_id")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "mcp_oauth_codes_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "admin_users" ("id")
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "mcp_oauth_codes_code_hash_key"
    ON "mcp_oauth_codes"("code_hash");

CREATE INDEX IF NOT EXISTS "mcp_oauth_codes_client_id_user_id_idx"
    ON "mcp_oauth_codes"("client_id", "user_id");

CREATE INDEX IF NOT EXISTS "mcp_oauth_codes_expires_at_idx"
    ON "mcp_oauth_codes"("expires_at");

CREATE TABLE IF NOT EXISTS "mcp_oauth_tokens" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "client_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "access_token_hash" TEXT NOT NULL,
    "refresh_token_hash" TEXT,
    "scope" TEXT NOT NULL DEFAULT 'mcp:draft',
    "resource" TEXT NOT NULL,
    "expires_at" DATETIME NOT NULL,
    "refresh_expires_at" DATETIME,
    "rotated_at" DATETIME,
    "revoked_at" DATETIME,
    "last_used_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mcp_oauth_tokens_client_id_fkey"
        FOREIGN KEY ("client_id") REFERENCES "mcp_oauth_clients" ("client_id")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "mcp_oauth_tokens_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "admin_users" ("id")
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "mcp_oauth_tokens_access_token_hash_key"
    ON "mcp_oauth_tokens"("access_token_hash");

CREATE UNIQUE INDEX IF NOT EXISTS "mcp_oauth_tokens_refresh_token_hash_key"
    ON "mcp_oauth_tokens"("refresh_token_hash");

CREATE INDEX IF NOT EXISTS "mcp_oauth_tokens_client_id_user_id_revoked_at_idx"
    ON "mcp_oauth_tokens"("client_id", "user_id", "revoked_at");

CREATE INDEX IF NOT EXISTS "mcp_oauth_tokens_expires_at_idx"
    ON "mcp_oauth_tokens"("expires_at");
