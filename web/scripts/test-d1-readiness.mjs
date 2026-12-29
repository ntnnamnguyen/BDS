import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

const root = process.cwd();
const migrationsDir = path.join(root, "prisma", "migrations");

function listMigrationFiles() {
  return fs
    .readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort();
}

function applyAllMigrations(db) {
  const migrationFiles = listMigrationFiles();
  for (const file of migrationFiles) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    db.exec(sql);
  }
  return migrationFiles;
}

test("migrations contain no unquoted DEFAULT [] or DEFAULT {} syntax", () => {
  const migrationFiles = listMigrationFiles();
  assert.ok(migrationFiles.length > 0, "Expected SQL migrations in prisma/migrations");

  for (const file of migrationFiles) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    assert.ok(
      !/\bDEFAULT\s+(\[\]|\{\})/i.test(sql),
      `${file} contains unquoted DEFAULT [] or DEFAULT {}`,
    );
  }
});

test("all migrations apply cleanly on SQLite and create required tables and columns", () => {
  const db = new DatabaseSync(":memory:");
  try {
    applyAllMigrations(db);

    const existingTables = new Set(
      db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all()
        .map((row) => String(row.name)),
    );

    const requiredTables = [
      "customer",
      "projects",
      "project_pages",
      "project_sales_policies",
      "project_quote_snapshots",
      "articles",
      "Media",
      "media_links",
      "media_reconciliations",
      "leads",
      "lead_activities",
      "admin_users",
      "admin_sessions",
      "audit_logs",
      "poi_landmarks",
      "site_contact_settings",
    ];

    for (const table of requiredTables) {
      assert.ok(existingTables.has(table), `Missing table ${table}`);
    }

    const projectColumns = new Set(
      db
        .prepare('PRAGMA table_info("projects")')
        .all()
        .map((column) => String(column.name)),
    );
    const requiredProjectColumns = [
      "legal_dossier",
      "product_type",
      "min_price_billion",
      "max_price_billion",
      "photo_taken_at",
      "tags",
      "handover_time",
      "area_key",
    ];
    for (const column of requiredProjectColumns) {
      assert.ok(
        projectColumns.has(column),
        `Missing projects.${column} column`,
      );
    }

    const leadColumns = new Set(
      db
        .prepare('PRAGMA table_info("leads")')
        .all()
        .map((column) => String(column.name)),
    );
    for (const column of ["intent", "watchlist_topics"]) {
      assert.ok(leadColumns.has(column), `Missing leads.${column} column`);
    }

    const poiColumns = new Set(
      db
        .prepare('PRAGMA table_info("poi_landmarks")')
        .all()
        .map((column) => String(column.name)),
    );
    assert.ok(poiColumns.has("status"), "Missing poi_landmarks.status column");

    const mediaColumns = new Set(
      db
        .prepare('PRAGMA table_info("Media")')
        .all()
        .map((column) => String(column.name)),
    );
    for (const column of [
      "asset_kind",
      "ai_tags",
      "search_text",
      "ai_status",
      "sha256",
      "preview_public_id",
      "updated_at",
    ]) {
      assert.ok(mediaColumns.has(column), `Missing Media.${column} column`);
    }

    const statusRows = db
      .prepare('SELECT "status", COUNT(*) AS c FROM "poi_landmarks" GROUP BY "status"')
      .all();
    const countsByStatus = Object.fromEntries(
      statusRows.map((row) => [String(row.status), Number(row.c)]),
    );
    assert.equal(countsByStatus.OPERATIONAL, 159);
    assert.equal(countsByStatus.UNDER_CONSTRUCTION, 16);
    assert.equal(countsByStatus.PLANNED, 2);
  } finally {
    db.close();
  }
});

test("minimal inserts produce valid JSON array defaults and empty string leads.phone", () => {
  const db = new DatabaseSync(":memory:");
  try {
    applyAllMigrations(db);
    const now = "2026-12-24T00:00:00.000Z";

    db.prepare(
      'INSERT INTO "projects" ("id", "name", "slug", "updated_at") VALUES (?, ?, ?, ?)',
    ).run("proj-1", "Test Project", "test-project", now);

    db.prepare(
      'INSERT INTO "project_pages" ("id", "project_id") VALUES (?, ?)',
    ).run("page-1", "proj-1");

    db.prepare(
      'INSERT INTO "articles" ("id", "slug", "title", "category", "content", "updated_at") VALUES (?, ?, ?, ?, ?, ?)',
    ).run("art-1", "test-article", "Test Article", "Pháp lý", "Nội dung mẫu", now);

    db.prepare(
      'INSERT INTO "leads" ("id", "full_name", "updated_at") VALUES (?, ?, ?)',
    ).run("lead-1", "Nguyen Van A", now);

    const project = db
      .prepare('SELECT "features", "tags" FROM "projects" WHERE "id" = ?')
      .get("proj-1");
    assert.equal(project.features, "[]");
    assert.deepEqual(JSON.parse(project.features), []);
    assert.equal(project.tags, "[]");
    assert.deepEqual(JSON.parse(project.tags), []);

    const projectPage = db
      .prepare('SELECT "blocks" FROM "project_pages" WHERE "id" = ?')
      .get("page-1");
    assert.equal(projectPage.blocks, "[]");
    assert.deepEqual(JSON.parse(projectPage.blocks), []);

    const article = db
      .prepare('SELECT "sources" FROM "articles" WHERE "id" = ?')
      .get("art-1");
    assert.equal(article.sources, "[]");
    assert.deepEqual(JSON.parse(article.sources), []);

    const lead = db
      .prepare('SELECT "phone" FROM "leads" WHERE "id" = ?')
      .get("lead-1");
    assert.equal(lead.phone, "");

    db.prepare(
      'INSERT INTO "Media" ("id", "publicId", "url") VALUES (?, ?, ?)',
    ).run("media-1", "ho-so-chung-cu/2026/12/test.webp", "/api/media/ho-so-chung-cu/2026/12/test.webp");
    const mediaRow = db
      .prepare('SELECT "ai_tags", "asset_kind", "ai_status" FROM "Media" WHERE "id" = ?')
      .get("media-1");
    assert.equal(mediaRow.ai_tags, "[]");
    assert.deepEqual(JSON.parse(mediaRow.ai_tags), []);
    assert.equal(mediaRow.asset_kind, "EDITORIAL");
    assert.equal(mediaRow.ai_status, "PENDING");
  } finally {
    db.close();
  }
});

test("init-local-d1.mjs is idempotent across consecutive runs and records d1_migrations", () => {
  const migrationFiles = listMigrationFiles();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bds-d1-readiness-"));
  const tmpDb = path.join(tmpDir, "local-d1.sqlite");
  let db = null;

  try {
    execFileSync(
      process.execPath,
      ["scripts/init-local-d1.mjs", "--db", tmpDb],
      { cwd: root, encoding: "utf8" },
    );
    execFileSync(
      process.execPath,
      ["scripts/init-local-d1.mjs", "--db", tmpDb],
      { cwd: root, encoding: "utf8" },
    );

    db = new DatabaseSync(tmpDb);
    const rows = db
      .prepare('SELECT "name" FROM "d1_migrations" ORDER BY "name"')
      .all()
      .map((row) => String(row.name));

    assert.equal(rows.length, migrationFiles.length);
    assert.deepEqual(rows, migrationFiles);

    const correctedPois = db
      .prepare(
        `SELECT "slug", "lat", "lng" FROM "poi_landmarks" WHERE "slug" IN ('cong-vien-tuoi-tre-thu-do', 'dai-hoc-xay-dung-ha-noi')`,
      )
      .all();
    assert.equal(correctedPois.length, 2);
    for (const poi of correctedPois) {
      assert.ok(Number(poi.lat) > 20.99 && Number(poi.lat) < 21.02, `${poi.slug} lat must be in inner Hai Ba Trung`);
      assert.ok(Number(poi.lng) > 105.83 && Number(poi.lng) < 105.87, `${poi.slug} lng must be in inner Hai Ba Trung`);
    }
  } finally {
    if (db) {
      db.close();
    }
    fs.rmSync(`${tmpDb}-wal`, { force: true });
    fs.rmSync(`${tmpDb}-shm`, { force: true });
    fs.rmSync(tmpDb, { force: true });
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("init-local-d1.mjs --list is read-only and reports unapplied vs applied migrations", () => {
  const migrationFiles = listMigrationFiles();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bds-d1-list-"));
  const tmpDb = path.join(tmpDir, "local-d1.sqlite");

  try {
    const emptyDb = new DatabaseSync(tmpDb);
    emptyDb.close();

    const beforeOut = execFileSync(
      process.execPath,
      ["scripts/init-local-d1.mjs", "--list", "--db", tmpDb],
      { cwd: root, encoding: "utf8" },
    );
    const beforePayload = JSON.parse(beforeOut);
    assert.equal(beforePayload.appliedCount, 0);
    assert.equal(beforePayload.totalCount, migrationFiles.length);
    assert.deepEqual(beforePayload.unapplied, migrationFiles);

    const verifyReadOnly = new DatabaseSync(tmpDb, { readOnly: true });
    try {
      const tables = verifyReadOnly
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all();
      assert.equal(tables.length, 0, "--list must not create tables on an empty database");
    } finally {
      verifyReadOnly.close();
    }

    execFileSync(
      process.execPath,
      ["scripts/init-local-d1.mjs", "--db", tmpDb],
      { cwd: root, encoding: "utf8" },
    );

    const afterOut = execFileSync(
      process.execPath,
      ["scripts/init-local-d1.mjs", "--list", "--db", tmpDb],
      { cwd: root, encoding: "utf8" },
    );
    const afterPayload = JSON.parse(afterOut);
    assert.equal(afterPayload.appliedCount, migrationFiles.length);
    assert.equal(afterPayload.totalCount, migrationFiles.length);
    assert.deepEqual(afterPayload.unapplied, []);
  } finally {
    fs.rmSync(`${tmpDb}-wal`, { force: true });
    fs.rmSync(`${tmpDb}-shm`, { force: true });
    fs.rmSync(tmpDb, { force: true });
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("package.json defines local init-local-d1.mjs scripts and remote cf d1 UUID scripts", () => {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(root, "package.json"), "utf8"),
  );
  const scripts = pkg.scripts ?? {};

  assert.equal(scripts["d1:init:local"], "node scripts/init-local-d1.mjs");
  assert.equal(scripts["d1:migrate:local"], "node scripts/init-local-d1.mjs");
  assert.equal(
    scripts["d1:migrations:list:local"],
    "node scripts/init-local-d1.mjs --list",
  );

  const remoteScripts = ["d1:migrate:remote", "d1:migrations:list:remote"];
  const remoteUuidPattern =
    /cf d1 migrations (?:apply|list) [0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;

  for (const name of remoteScripts) {
    const command = scripts[name];
    assert.equal(typeof command, "string", `Missing script ${name}`);
    assert.ok(
      command.includes("--dir prisma/migrations"),
      `Script ${name} must pass --dir prisma/migrations`,
    );
    assert.ok(
      !/\s--local\b/.test(command),
      `Remote script ${name} must not include --local`,
    );
    assert.match(
      command,
      remoteUuidPattern,
      `Remote script ${name} must pass a D1 database UUID for cf CLI`,
    );
  }
});

test("getPrisma stays request-scoped without isolate-global PrismaClient caching", () => {
  const prismaFilePath = path.join(root, "src", "server", "db", "prisma.ts");
  const prismaSrc = fs.readFileSync(prismaFilePath, "utf8");

  assert.equal(
    /\bnew\s+(?:WeakMap|Map)\s*[<(]/.test(prismaSrc),
    false,
    "prisma.ts must not cache PrismaClient in a module-level WeakMap/Map across Worker requests",
  );
  assert.equal(
    /\bprismaClientCache\b/.test(prismaSrc),
    false,
    "prisma.ts must not define prismaClientCache",
  );
  assert.ok(prismaSrc.includes('import { cache } from "react"'));
  assert.ok(prismaSrc.includes("cache("));
  assert.ok(prismaSrc.includes("new PrismaD1("));
  assert.ok(prismaSrc.includes("new PrismaClient({ adapter })"));

  const srcDir = path.join(root, "src");
  const generatedDir = path.join(srcDir, "generated");
  const matches = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (fullPath === generatedDir) continue;
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
        const content = fs.readFileSync(fullPath, "utf8");
        if (content.includes("new PrismaClient(")) {
          matches.push(path.relative(root, fullPath).replaceAll(path.sep, "/"));
        }
      }
    }
  }

  walk(srcDir);
  assert.deepEqual(
    matches,
    ["src/server/db/prisma.ts"],
    "new PrismaClient( must only be instantiated inside src/server/db/prisma.ts",
  );
});
