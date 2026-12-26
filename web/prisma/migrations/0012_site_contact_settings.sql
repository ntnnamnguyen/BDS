-- Create singleton site contact settings table manageable by ADMIN users

CREATE TABLE IF NOT EXISTS "site_contact_settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "phone_display" TEXT NOT NULL,
    "email" TEXT,
    "zalo_url" TEXT,
    "facebook_url" TEXT,
    "updated_by_id" TEXT,
    "updated_by_name" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO "site_contact_settings" (
    "id",
    "phone_display",
    "email",
    "zalo_url",
    "facebook_url",
    "created_at",
    "updated_at"
) VALUES (
    'default',
    '0817 130 369',
    'contact@hosochungcu.com',
    'https://zalo.me/0817130369',
    NULL,
    '2026-12-26T00:00:00.000Z',
    '2026-12-26T00:00:00.000Z'
);
