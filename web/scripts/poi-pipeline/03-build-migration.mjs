#!/usr/bin/env node
/**
 * Phase 2 — Step 3: 03-build-migration.mjs
 *
 * - Reads approved output/hanoi-pois.master.json (177 POIs).
 * - Cross-checks all read-only Sheet fields (name, slug, category, address, is_regional, note)
 *   against the 5 source CSVs in input/ and validates coordinates, bounding box, categories,
 *   regional hubs (6), coord_source provenance, and 0007 UUID preservation.
 * - Generates idempotent Cloudflare D1 / SQLite migration:
 *     web/prisma/migrations/0013_seed_hanoi_pois_catalog.sql
 *   using batched INSERT ... ON CONFLICT("slug") DO UPDATE SET ... (preserving 0007 UUIDs).
 * - Verifies the generated migration in-memory with node:sqlite on top of 0007_poi_landmarks.sql.
 */

import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  DEMOTE_REGIONAL_SLUGS,
  INPUT_DIR,
  INPUT_FILES,
  OUTPUT_DIR,
  POI_CATEGORIES,
  REGIONAL_SLUGS,
  WEB_DIR,
  haversineMeters,
  isInsideBbox,
  load0007SqlCoords,
  parseCsv,
  round6,
} from "./lib/shared.mjs";

const ALLOWED_COORD_SOURCES = new Set([
  "sheet_existing",
  "osm_overpass",
  "mapbox_search",
  "manual_inspector",
]);
const BATCH_SIZE = 25;

function loadCanonicalSheetRows() {
  const rowsBySlug = new Map();
  const orderBySlug = new Map();
  let orderIndex = 0;

  for (const src of INPUT_FILES) {
    const filePath = path.join(INPUT_DIR, src.file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing source CSV: ${filePath}`);
    }
    const is0007 = src.cluster === "0007";
    const rows = parseCsv(fs.readFileSync(filePath, "utf8"));
    for (const row of rows) {
      const slug = row["slug"];
      if (!slug) throw new Error(`Empty slug in ${src.file}`);
      if (rowsBySlug.has(slug)) throw new Error(`Duplicate slug in CSVs: ${slug}`);

      rowsBySlug.set(slug, {
        cluster: src.cluster,
        sheet_stt: Number(row["STT"]) || null,
        existing_id: is0007 ? row["ID (DB)"] || null : null,
        name: row["Tên POI"],
        slug,
        category: row["Nhóm (category)"],
        address: is0007
          ? row["Địa chỉ hành chính mới (cần chuẩn hóa)"]
          : row["Địa chỉ hành chính mới (Hà Nội)"],
        is_regional:
          String(is0007 ? row["is_regional (mới)"] : row["is_regional"])
            .trim()
            .toUpperCase() === "TRUE",
        note: row["Ghi chú (note)"] || "",
      });
      orderBySlug.set(slug, orderIndex);
      orderIndex += 1;
    }
  }
  return { rowsBySlug, orderBySlug };
}

function sqlString(value) {
  if (value === null || value === undefined) return "NULL";
  const str = String(value);
  if (str.length === 0) return "NULL";
  if (str.includes("\0")) {
    throw new Error("Unexpected NUL byte in SQL string value");
  }
  return `'${str.replace(/'/g, "''")}'`;
}

function sqlRequiredString(value) {
  const str = String(value ?? "");
  if (!str) throw new Error("Required SQL string is empty");
  if (str.includes("\0")) {
    throw new Error("Unexpected NUL byte in SQL string value");
  }
  return `'${str.replace(/'/g, "''")}'`;
}

function validateAndOrderPois(masterDoc, sheetRowsBySlug, orderBySlug, sql0007Map) {
  if (!Array.isArray(masterDoc?.pois) || masterDoc.pois.length !== 177) {
    throw new Error(`Expected 177 POIs in master JSON, got ${masterDoc?.pois?.length}`);
  }

  const seenSlugs = new Set();
  const regionalSlugs = [];
  const validated = [];

  for (const p of masterDoc.pois) {
    if (!p.slug || seenSlugs.has(p.slug)) {
      throw new Error(`Invalid or duplicate slug in master JSON: "${p.slug}"`);
    }
    seenSlugs.add(p.slug);

    const sheet = sheetRowsBySlug.get(p.slug);
    if (!sheet) {
      throw new Error(`Slug "${p.slug}" missing from source CSVs`);
    }

    // Read-only administrative contract check
    for (const field of ["name", "slug", "category", "address", "is_regional", "note"]) {
      if (p[field] !== sheet[field]) {
        throw new Error(
          `Read-only field mismatch on "${p.slug}.${field}": master=${JSON.stringify(p[field])} vs csv=${JSON.stringify(sheet[field])}`
        );
      }
    }

    if (p.name.length < 1 || p.name.length > 160) {
      throw new Error(`Invalid name length on "${p.slug}": ${p.name.length}`);
    }
    if (p.slug.length < 1 || p.slug.length > 180) {
      throw new Error(`Invalid slug length on "${p.slug}": ${p.slug.length}`);
    }
    if (!POI_CATEGORIES.includes(p.category)) {
      throw new Error(`Invalid category "${p.category}" on "${p.slug}"`);
    }
    if (p.status === "RED") {
      throw new Error(`Cannot build migration while "${p.slug}" still has status RED`);
    }
    if (typeof p.lat !== "number" || !Number.isFinite(p.lat) || typeof p.lng !== "number" || !Number.isFinite(p.lng)) {
      throw new Error(`Missing or non-finite coordinates on "${p.slug}"`);
    }
    if (!isInsideBbox(p.lat, p.lng, p.slug)) {
      throw new Error(`Coordinates (${p.lat}, ${p.lng}) out of allowed Hanoi bbox on "${p.slug}"`);
    }
    if (!ALLOWED_COORD_SOURCES.has(p.coord_source)) {
      throw new Error(`Invalid coord_source "${p.coord_source}" on "${p.slug}"`);
    }

    if (p.is_regional) regionalSlugs.push(p.slug);
    if (DEMOTE_REGIONAL_SLUGS.has(p.slug) && p.is_regional) {
      throw new Error(`Slug "${p.slug}" must remain is_regional = false`);
    }

    if (sheet.cluster === "0007") {
      const orig = sql0007Map.get(p.slug);
      if (!orig) {
        throw new Error(`Missing 0007 SQL entry for "${p.slug}"`);
      }
      if (p.existing_id !== orig.id) {
        throw new Error(`0007 existing_id mismatch for "${p.slug}": ${p.existing_id} vs ${orig.id}`);
      }
    }

    validated.push({
      ...p,
      lat: round6(p.lat),
      lng: round6(p.lng),
      _order: orderBySlug.get(p.slug),
      _is0007: sheet.cluster === "0007",
      _existingId: sheet.existing_id,
    });
  }

  if (regionalSlugs.length !== REGIONAL_SLUGS.size || !regionalSlugs.every((s) => REGIONAL_SLUGS.has(s))) {
    throw new Error(`Regional slugs mismatch: got [${regionalSlugs.join(", ")}]`);
  }

  // Pairwise minimum distance sanity check
  let minPairDist = Infinity;
  let minPair = null;
  for (let i = 0; i < validated.length; i += 1) {
    for (let j = i + 1; j < validated.length; j += 1) {
      const d = haversineMeters(validated[i].lat, validated[i].lng, validated[j].lat, validated[j].lng);
      if (d < minPairDist) {
        minPairDist = d;
        minPair = [validated[i].slug, validated[j].slug];
      }
    }
  }
  if (minPairDist < 5) {
    throw new Error(`Duplicate pin detected (< 5m): ${minPair[0]} <-> ${minPair[1]} (${minPairDist.toFixed(1)}m)`);
  }

  // Deterministic canonical order (0007 first, then Clusters 1..4)
  validated.sort((a, b) => a._order - b._order);

  let nextNewSeq = 21;
  const rowsWithIds = validated.map((p) => {
    let id;
    if (p._is0007) {
      id = p._existingId;
    } else {
      id = `10000000-0000-4000-8000-${String(nextNewSeq).padStart(12, "0")}`;
      nextNewSeq += 1;
    }
    return { ...p, id };
  });

  return { rows: rowsWithIds, minPairDist, minPair };
}

function buildMigrationSql(rows, timestampIso) {
  const lines = [
    "-- Seed & synchronize full 177-landmark Hanoi POI catalog (NQ 1656 addresses + Inspector-verified coordinates).",
    "-- Preserves existing 0007 UUIDs via ON CONFLICT(slug) DO UPDATE, updates 0007 entries (incl. lotte-center-lieu-giai is_regional=false),",
    "-- and inserts 157 new Hanoi POIs across Clusters 1-4.",
    "",
  ];

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    lines.push(
      'INSERT INTO "poi_landmarks" ("id", "name", "slug", "category", "address", "lat", "lng", "note", "is_regional", "created_at", "updated_at") VALUES'
    );
    batch.forEach((p, idx) => {
      const tuple = `(${[
        sqlRequiredString(p.id),
        sqlRequiredString(p.name),
        sqlRequiredString(p.slug),
        sqlRequiredString(p.category),
        sqlString(p.address),
        String(p.lat),
        String(p.lng),
        sqlString(p.note),
        p.is_regional ? "true" : "false",
        sqlRequiredString(timestampIso),
        sqlRequiredString(timestampIso),
      ].join(", ")})`;
      lines.push(idx === batch.length - 1 ? tuple : `${tuple},`);
    });
    lines.push('ON CONFLICT("slug") DO UPDATE SET');
    lines.push('  "name" = excluded."name",');
    lines.push('  "category" = excluded."category",');
    lines.push('  "address" = excluded."address",');
    lines.push('  "lat" = excluded."lat",');
    lines.push('  "lng" = excluded."lng",');
    lines.push('  "note" = excluded."note",');
    lines.push('  "is_regional" = excluded."is_regional",');
    lines.push('  "updated_at" = excluded."updated_at";');
    lines.push("");
  }

  return lines.join("\n");
}

function verifySqlInMemory(sql0007Path, migrationSql, expectedRows) {
  const db = new DatabaseSync(":memory:");
  try {
    const sql0007 = fs.readFileSync(sql0007Path, "utf8");
    db.exec(sql0007);
    db.exec(migrationSql);
    // Re-run 0013 to verify full idempotency
    db.exec(migrationSql);

    const totalRow = db.prepare('SELECT COUNT(*) AS c FROM "poi_landmarks"').get();
    if (totalRow.c !== 177) {
      throw new Error(`SQLite verification expected 177 rows, got ${totalRow.c}`);
    }

    const regRows = db.prepare('SELECT "slug" FROM "poi_landmarks" WHERE "is_regional" = 1').all();
    if (regRows.length !== 6 || !regRows.every((r) => REGIONAL_SLUGS.has(r.slug))) {
      throw new Error(`SQLite verification regional mismatch: ${JSON.stringify(regRows)}`);
    }

    const lotte = db
      .prepare('SELECT "id", "is_regional" FROM "poi_landmarks" WHERE "slug" = ?')
      .get("lotte-center-lieu-giai");
    if (!lotte || lotte.id !== "10000000-0000-4000-8000-000000000020" || lotte.is_regional !== 0) {
      throw new Error(`SQLite verification failed for lotte-center-lieu-giai: ${JSON.stringify(lotte)}`);
    }

    const dbBySlug = new Map(
      db.prepare('SELECT * FROM "poi_landmarks"').all().map((r) => [r.slug, r])
    );
    for (const exp of expectedRows) {
      const actual = dbBySlug.get(exp.slug);
      if (!actual) throw new Error(`Missing row in SQLite: ${exp.slug}`);
      if (actual.id !== exp.id) throw new Error(`ID mismatch for ${exp.slug}: ${actual.id} vs ${exp.id}`);
      if (Math.abs(actual.lat - exp.lat) > 1e-6 || Math.abs(actual.lng - exp.lng) > 1e-6) {
        throw new Error(`Coords mismatch for ${exp.slug}`);
      }
      if (actual.address !== (exp.address || null)) {
        throw new Error(`Address mismatch for ${exp.slug}`);
      }
    }
  } finally {
    db.close();
  }
}

function main() {
  const masterPath = path.join(OUTPUT_DIR, "hanoi-pois.master.json");
  if (!fs.existsSync(masterPath)) {
    throw new Error(`Missing approved master JSON: ${masterPath}`);
  }
  const masterDoc = JSON.parse(fs.readFileSync(masterPath, "utf8"));
  const { rowsBySlug, orderBySlug } = loadCanonicalSheetRows();
  const sql0007Path = path.join(WEB_DIR, "prisma", "migrations", "0007_poi_landmarks.sql");
  const sql0007Map = load0007SqlCoords();

  const { rows, minPairDist, minPair } = validateAndOrderPois(
    masterDoc,
    rowsBySlug,
    orderBySlug,
    sql0007Map
  );

  const timestampIso =
    typeof masterDoc.exported_at === "string" && !Number.isNaN(Date.parse(masterDoc.exported_at))
      ? masterDoc.exported_at
      : "2026-12-26T12:32:30.000Z";

  const migrationSql = buildMigrationSql(rows, timestampIso);
  verifySqlInMemory(sql0007Path, migrationSql, rows);

  const outSqlPath = path.join(WEB_DIR, "prisma", "migrations", "0013_seed_hanoi_pois_catalog.sql");
  fs.writeFileSync(outSqlPath, migrationSql, "utf8");

  console.log("[03-build-migration] DONE ->", outSqlPath);
  console.log(
    JSON.stringify(
      {
        totalRows: rows.length,
        batches: Math.ceil(rows.length / BATCH_SIZE),
        timestampIso,
        minPairDistanceMeters: Math.round(minPairDist * 10) / 10,
        minPair,
        regionalCount: rows.filter((r) => r.is_regional).length,
      },
      null,
      2
    )
  );
}

main();
