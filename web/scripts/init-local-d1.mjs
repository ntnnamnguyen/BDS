import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

function parseArgs(argv) {
  let dbArg = null;
  let listOnly = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--list") {
      listOnly = true;
      continue;
    }
    if (arg === "--db") {
      const value = argv[i + 1];
      if (!value || value.startsWith("-")) {
        console.error("Missing path value after --db.");
        process.exit(1);
      }
      dbArg = value;
      i += 1;
      continue;
    }
    if (arg.startsWith("--db=")) {
      const value = arg.slice("--db=".length);
      if (!value) {
        console.error("Missing path value for --db=<path>.");
        process.exit(1);
      }
      dbArg = value;
      continue;
    }
    if (arg.startsWith("-")) {
      console.error(`Unknown flag: ${arg}`);
      process.exit(1);
    }
  }

  return { dbArg, listOnly };
}

function isInitializedDatabase(dbPath) {
  let db = null;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    return hasTable(db, "d1_migrations") || hasTable(db, "projects");
  } catch {
    return false;
  } finally {
    if (db) {
      db.close();
    }
  }
}

function resolveTargetDatabases(baseDir, dbArg, listOnly) {
  if (dbArg !== null) {
    const resolvedDbPath = path.resolve(baseDir, dbArg);
    if (listOnly && !fs.existsSync(resolvedDbPath)) {
      console.error(`Local D1 database file not found: ${resolvedDbPath}`);
      process.exit(1);
    }
    if (!listOnly) {
      fs.mkdirSync(path.dirname(resolvedDbPath), { recursive: true });
    }
    return [resolvedDbPath];
  }

  const d1StateDir = path.join(
    baseDir,
    ".cloudflare",
    "state",
    "v3",
    "d1",
    "miniflare-D1DatabaseObject",
  );

  if (!fs.existsSync(d1StateDir)) {
    console.error(
      "Local Miniflare D1 directory not found. Run `pnpm dev` or `pnpm start` once first to initialize `.cloudflare/state`.",
    );
    process.exit(1);
  }

  const sqlitePaths = fs
    .readdirSync(d1StateDir)
    .filter((name) => name.endsWith(".sqlite") && name !== "metadata.sqlite")
    .sort()
    .map((name) => path.join(d1StateDir, name));

  if (sqlitePaths.length === 0) {
    console.error("No Miniflare D1 .sqlite database file found under", d1StateDir);
    process.exit(1);
  }

  if (sqlitePaths.length > 1) {
    const initialized = sqlitePaths.filter(isInitializedDatabase);
    if (initialized.length > 0) {
      return initialized;
    }
  }

  return sqlitePaths;
}

function hasTable(db, tableName) {
  return Boolean(
    db
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(tableName),
  );
}

function hasColumn(db, tableName, columnName) {
  if (!hasTable(db, tableName)) {
    return false;
  }
  return db
    .prepare(`PRAGMA table_info("${tableName}")`)
    .all()
    .some((column) => String(column.name) === columnName);
}

function shouldSkipLegacyMigration(db, file) {
  switch (file) {
    case "0001_init.sql":
      return hasTable(db, "projects");
    case "0003_legal_dossier_and_suitability.sql":
      return hasColumn(db, "projects", "legal_dossier");
    case "0004_lead_intent_watchlist.sql":
      return hasColumn(db, "leads", "intent");
    case "0005_product_type_and_price_bounds.sql":
      return hasColumn(db, "projects", "product_type");
    case "0006_project_lifestyle_tags.sql":
      return hasColumn(db, "projects", "tags");
    case "0007_poi_landmarks.sql":
      return hasTable(db, "poi_landmarks");
    case "0008_project_handover_time.sql":
      return hasColumn(db, "projects", "handover_time");
    case "0009_project_sales_policies.sql":
      return hasTable(db, "project_sales_policies");
    case "0010_project_quote_snapshots.sql":
      return hasTable(db, "project_quote_snapshots");
    case "0011_project_area_key.sql":
      return hasColumn(db, "projects", "area_key");
    case "0012_site_contact_settings.sql":
      return hasTable(db, "site_contact_settings");
    case "0014_poi_operational_status.sql":
      return hasColumn(db, "poi_landmarks", "status");
    default:
      return false;
  }
}

const root = process.cwd();
const { dbArg, listOnly } = parseArgs(process.argv.slice(2));
const targetDbPaths = resolveTargetDatabases(root, dbArg, listOnly);

const migrationsDir = path.join(root, "prisma", "migrations");
const migrationFiles = fs
  .readdirSync(migrationsDir)
  .filter((name) => name.endsWith(".sql"))
  .sort();

if (listOnly) {
  const reports = targetDbPaths.map((dbPath) => {
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      const appliedMigrations = hasTable(db, "d1_migrations")
        ? new Set(
            db
              .prepare('SELECT "name" FROM "d1_migrations"')
              .all()
              .map((row) => String(row.name)),
          )
        : new Set();
      const unapplied = migrationFiles.filter(
        (file) => !appliedMigrations.has(file),
      );
      return {
        database: path.basename(dbPath),
        appliedCount: appliedMigrations.size,
        totalCount: migrationFiles.length,
        unapplied,
      };
    } finally {
      db.close();
    }
  });
  console.log(
    JSON.stringify(reports.length === 1 ? reports[0] : reports, null, 2),
  );
  process.exit(0);
}

for (const dbPath of targetDbPaths) {
  const db = new DatabaseSync(dbPath);
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS "d1_migrations" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "name" TEXT UNIQUE NOT NULL,
        "applied_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const appliedMigrations = new Set(
      db
        .prepare('SELECT "name" FROM "d1_migrations"')
        .all()
        .map((row) => String(row.name)),
    );
    const recordMigration = db.prepare(
      'INSERT OR IGNORE INTO "d1_migrations" ("name") VALUES (?)',
    );

    for (const file of migrationFiles) {
      if (appliedMigrations.has(file)) {
        continue;
      }
      if (!shouldSkipLegacyMigration(db, file)) {
        const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
        db.exec(sql);
      }
      recordMigration.run(file);
      appliedMigrations.add(file);
    }

    const counts = {
      migrationsApplied: db
        .prepare('SELECT COUNT(*) AS c FROM "d1_migrations"')
        .get().c,
      projects: db.prepare('SELECT COUNT(*) AS c FROM "projects"').get().c,
      articles: db.prepare('SELECT COUNT(*) AS c FROM "articles"').get().c,
      adminUsers: db.prepare('SELECT COUNT(*) AS c FROM "admin_users"').get().c,
      poiLandmarks: db
        .prepare('SELECT COUNT(*) AS c FROM "poi_landmarks"')
        .get().c,
      salesPolicies: db
        .prepare('SELECT COUNT(*) AS c FROM "project_sales_policies"')
        .get().c,
      quoteSnapshots: db
        .prepare('SELECT COUNT(*) AS c FROM "project_quote_snapshots"')
        .get().c,
    };
    console.log(`Initialized local D1 (${path.basename(dbPath)}):`, counts);
  } finally {
    db.close();
  }
}
