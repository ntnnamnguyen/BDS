import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const root = process.cwd();
const d1StateDir = path.join(
  root,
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

const sqliteFiles = fs
  .readdirSync(d1StateDir)
  .filter((name) => name.endsWith(".sqlite") && name !== "metadata.sqlite");

if (sqliteFiles.length === 0) {
  console.error("No Miniflare D1 .sqlite database file found under", d1StateDir);
  process.exit(1);
}

const migrationsDir = path.join(root, "prisma", "migrations");
const migrationFiles = fs
  .readdirSync(migrationsDir)
  .filter((name) => name.endsWith(".sql"))
  .sort();

for (const dbFile of sqliteFiles) {
  const dbPath = path.join(d1StateDir, dbFile);
  const db = new DatabaseSync(dbPath);
  const hasProjects = Boolean(
    db
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'projects'",
      )
      .get(),
  );

  const projectColumns = new Set(
    db
      .prepare('PRAGMA table_info("projects")')
      .all()
      .map((column) => String(column.name)),
  );
  const leadColumns = new Set(
    db
      .prepare('PRAGMA table_info("leads")')
      .all()
      .map((column) => String(column.name)),
  );

  for (const file of migrationFiles) {
    if (file === "0001_init.sql" && hasProjects) {
      continue;
    }
    if (
      file === "0003_legal_dossier_and_suitability.sql" &&
      projectColumns.has("legal_dossier")
    ) {
      continue;
    }
    if (
      file === "0004_lead_intent_watchlist.sql" &&
      leadColumns.has("intent")
    ) {
      continue;
    }
    if (
      file === "0005_product_type_and_price_bounds.sql" &&
      projectColumns.has("product_type")
    ) {
      continue;
    }
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    db.exec(sql);
  }

  const counts = {
    projects: db.prepare('SELECT COUNT(*) AS c FROM "projects"').get().c,
    articles: db.prepare('SELECT COUNT(*) AS c FROM "articles"').get().c,
    adminUsers: db.prepare('SELECT COUNT(*) AS c FROM "admin_users"').get().c,
  };
  db.close();
  console.log(`Initialized local D1 (${dbFile}):`, counts);
}
