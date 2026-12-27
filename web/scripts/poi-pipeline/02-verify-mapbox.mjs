#!/usr/bin/env node
/**
 * Phase 1 — Step 2: 02-verify-mapbox.mjs
 *
 * - Reads output/candidates.json (all 177 POIs).
 * - Verifies every POI with coordinates against Mapbox Matrix API (driving profile),
 *   in batches of <= 22 destinations from 3 anchor points (Hồ Hoàn Kiếm, Keangnam, Ocean Park 1).
 * - Evaluates the 4 mandatory criteria to classify GREEN / YELLOW / RED:
 *     1. Hanoi bounding box (sole exception: bv-vinmec-ocean-park-2 in Hung Yen) & non-null coords
 *     2. snap_distance_m > 50m (RED if > 120m) or waypoint.name differs from frontage road
 *     3. min_peer_distance_m < 30m (RED if < 5m duplicate pin)
 *     4. duration == null or detour_ratio (driving_distance / straight_line_distance) > 2.2 (RED if > 3.0)
 * - Writes output/verified.json and gitignored output/inspector-config.json.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  BBOX_EXCEPTIONS,
  CACHE_DIR,
  HANOI_BBOX,
  OUTPUT_DIR,
  configureIPv4Networking,
  ensureDir,
  getMapboxToken,
  haversineMeters,
  httpsRequestIPv4,
  isInsideBbox,
  roadMatchesWaypoint,
  round6,
  sleep,
} from "./lib/shared.mjs";

configureIPv4Networking();

const MAX_DEST_PER_BATCH = 22;

async function resolveAnchors(pois, token) {
  const bySlug = new Map(pois.map((p) => [p.slug, p]));
  const hoanKiem = bySlug.get("ho-hoan-kiem");
  const keangnam = bySlug.get("keangnam-landmark-72");

  if (!hoanKiem?.lat || !keangnam?.lat) {
    throw new Error("Missing coordinates for anchor ho-hoan-kiem or keangnam-landmark-72");
  }

  // Pick Ocean Park 1 anchor from verified API-fetched candidates (never hardcoded from memory)
  let oceanParkAnchor = null;
  for (const slug of [
    "vincom-mega-mall-ocean-park",
    "technopark-tower-ocean-park",
    "dai-hoc-vinuni",
    "truong-lien-cap-vinschool-ocean-park",
  ]) {
    const p = bySlug.get(slug);
    if (p && p.lat !== null && p.lng !== null && isInsideBbox(p.lat, p.lng, p.slug)) {
      oceanParkAnchor = {
        id: "ocean-park-1",
        name: `Vinhomes Ocean Park 1 (${p.name})`,
        lat: p.lat,
        lng: p.lng,
        source: `candidate:${p.slug}`,
      };
      break;
    }
  }

  if (!oceanParkAnchor) {
    // Fallback to Mapbox Geocoding API for Vinhomes Ocean Park 1
    const url =
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent("Vinhomes Ocean Park, Gia Lâm, Hà Nội")}.json` +
      `?country=vn&limit=1&access_token=${encodeURIComponent(token)}`;
    const res = await httpsRequestIPv4(url, { timeoutMs: 15000 });
    if (!res.ok) throw new Error(`Failed to resolve Ocean Park 1 anchor via Mapbox: HTTP ${res.status}`);
    const json = res.json();
    const feat = json.features?.[0];
    if (!feat?.center) throw new Error("Mapbox Geocoding returned no feature for Vinhomes Ocean Park 1 anchor");
    oceanParkAnchor = {
      id: "ocean-park-1",
      name: "Vinhomes Ocean Park 1",
      lat: round6(feat.center[1]),
      lng: round6(feat.center[0]),
      source: "mapbox_search_anchor",
    };
  }

  return [
    {
      id: "ho-hoan-kiem",
      name: "Hồ Hoàn Kiếm",
      lat: hoanKiem.lat,
      lng: hoanKiem.lng,
      source: "candidate:ho-hoan-kiem",
    },
    {
      id: "keangnam-landmark-72",
      name: "Keangnam Landmark 72",
      lat: keangnam.lat,
      lng: keangnam.lng,
      source: "candidate:keangnam-landmark-72",
    },
    oceanParkAnchor,
  ];
}

async function fetchMatrixBatch(anchors, batchPois, batchIndex, token) {
  const cacheDir = path.join(CACHE_DIR, "mapbox_matrix");
  ensureDir(cacheDir);

  const coords = [
    ...anchors.map((a) => `${a.lng},${a.lat}`),
    ...batchPois.map((p) => `${p.lng},${p.lat}`),
  ];
  const coordStr = coords.join(";");
  const hash = crypto.createHash("sha256").update(coordStr).digest("hex").slice(0, 12);
  const cacheFile = path.join(cacheDir, `batch-${String(batchIndex).padStart(2, "0")}-${hash}.json`);

  if (fs.existsSync(cacheFile)) {
    return {
      data: JSON.parse(fs.readFileSync(cacheFile, "utf8")),
      cached: true,
      cacheFile,
    };
  }

  const sourceIndices = anchors.map((_, idx) => idx).join(";");
  const destIndices = batchPois.map((_, idx) => anchors.length + idx).join(";");

  const url =
    `https://api.mapbox.com/directions-matrix/v1/mapbox/driving/${coordStr}` +
    `?sources=${sourceIndices}&destinations=${destIndices}&annotations=duration,distance&access_token=${encodeURIComponent(token)}`;

  const res = await httpsRequestIPv4(url, { timeoutMs: 25000 });
  if (!res.ok) {
    throw new Error(`Mapbox Matrix API batch ${batchIndex} failed (HTTP ${res.status}): ${res.text.slice(0, 300)}`);
  }
  const json = res.json();
  if (json.code !== "Ok") {
    throw new Error(`Mapbox Matrix API batch ${batchIndex} returned code=${json.code}: ${json.message || ""}`);
  }

  const payload = {
    batch_index: batchIndex,
    fetched_at: new Date().toISOString(),
    anchor_ids: anchors.map((a) => a.id),
    destination_slugs: batchPois.map((p) => p.slug),
    code: json.code,
    sources: json.sources,
    destinations: json.destinations,
    durations: json.durations,
    distances: json.distances,
  };
  fs.writeFileSync(cacheFile, JSON.stringify(payload, null, 2));
  await sleep(200);
  return { data: payload, cached: false, cacheFile };
}

function computePeerDistances(pois) {
  const peerMap = new Map();
  const valid = pois.filter((p) => typeof p.lat === "number" && typeof p.lng === "number");

  for (let i = 0; i < valid.length; i += 1) {
    const a = valid[i];
    let minDist = Infinity;
    let nearestSlug = null;
    let nearestName = null;

    for (let j = 0; j < valid.length; j += 1) {
      if (i === j) continue;
      const b = valid[j];
      const d = haversineMeters(a.lat, a.lng, b.lat, b.lng);
      if (d < minDist) {
        minDist = d;
        nearestSlug = b.slug;
        nearestName = b.name;
      }
    }

    peerMap.set(a.slug, {
      min_peer_distance_m: Number.isFinite(minDist) ? Math.round(minDist * 10) / 10 : null,
      nearest_peer_slug: nearestSlug,
      nearest_peer_name: nearestName,
    });
  }
  return peerMap;
}

async function main() {
  ensureDir(CACHE_DIR);
  ensureDir(OUTPUT_DIR);

  const candidatesPath = path.join(OUTPUT_DIR, "candidates.json");
  if (!fs.existsSync(candidatesPath)) {
    throw new Error(`Missing ${candidatesPath}. Run 01-fetch-candidates.mjs first.`);
  }
  const candidatesDoc = JSON.parse(fs.readFileSync(candidatesPath, "utf8"));
  const pois = candidatesDoc.pois;

  const { token, source: tokenSource } = getMapboxToken();
  if (!token) {
    throw new Error("NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN not found");
  }
  console.log(`[02-verify-mapbox] Loaded ${pois.length} POIs. Mapbox token from ${tokenSource}.`);

  const anchors = await resolveAnchors(pois, token);
  console.log(
    `[02-verify-mapbox] Anchors:\n` +
      anchors.map((a) => `  - ${a.id}: (${a.lat}, ${a.lng}) [${a.source}]`).join("\n")
  );

  // Batch all POIs with non-null coords (<= 22 destinations per request)
  const withCoords = pois.filter((p) => typeof p.lat === "number" && typeof p.lng === "number");
  const matrixBySlug = new Map();

  let liveBatches = 0;
  let cachedBatches = 0;
  const totalBatches = Math.ceil(withCoords.length / MAX_DEST_PER_BATCH);

  for (let b = 0; b < totalBatches; b += 1) {
    const slice = withCoords.slice(b * MAX_DEST_PER_BATCH, (b + 1) * MAX_DEST_PER_BATCH);
    const { data, cached, cacheFile } = await fetchMatrixBatch(anchors, slice, b + 1, token);
    if (cached) cachedBatches += 1;
    else liveBatches += 1;

    for (let idx = 0; idx < slice.length; idx += 1) {
      const poi = slice[idx];
      const destWp = data.destinations?.[idx] || null;
      const anchorMetrics = anchors.map((anchor, aIdx) => {
        const durS = data.durations?.[aIdx]?.[idx] ?? null;
        const distM = data.distances?.[aIdx]?.[idx] ?? null;
        const crowM = Math.round(haversineMeters(anchor.lat, anchor.lng, poi.lat, poi.lng));
        const detourRatio =
          distM !== null && crowM >= 500 ? Number((distM / crowM).toFixed(2)) : null;
        return {
          anchor_id: anchor.id,
          anchor_name: anchor.name,
          duration_s: durS !== null ? Math.round(durS) : null,
          duration_min: durS !== null ? Number((durS / 60).toFixed(1)) : null,
          driving_distance_m: distM !== null ? Math.round(distM) : null,
          crow_distance_m: crowM,
          detour_ratio: detourRatio,
        };
      });

      const snappedLng = Array.isArray(destWp?.location) ? round6(destWp.location[0]) : null;
      const snappedLat = Array.isArray(destWp?.location) ? round6(destWp.location[1]) : null;
      const snapDistM =
        snappedLat !== null && snappedLng !== null
          ? Math.round(haversineMeters(poi.lat, poi.lng, snappedLat, snappedLng) * 10) / 10
          : null;

      matrixBySlug.set(poi.slug, {
        batch_cache_file: path.relative(OUTPUT_DIR, cacheFile),
        snapped_lat: snappedLat,
        snapped_lng: snappedLng,
        snap_distance_m: snapDistM,
        mapbox_reported_snap_m: typeof destWp?.distance === "number" ? Math.round(destWp.distance * 10) / 10 : null,
        waypoint_name: destWp?.name ?? "",
        anchors: anchorMetrics,
      });
    }
  }

  console.log(
    `[02-verify-mapbox] Completed ${totalBatches} Matrix batches (live=${liveBatches}, cached=${cachedBatches}) for ${withCoords.length} geocoded POIs.`
  );

  const peerMap = computePeerDistances(pois);

  const stats = {
    total: pois.length,
    GREEN: 0,
    YELLOW: 0,
    RED: 0,
    by_cluster: {},
    by_flag: {},
    by_coord_source: {},
  };

  const verifiedPois = pois.map((poi) => {
    const redFlags = [];
    const yellowFlags = [];

    const peer = peerMap.get(poi.slug) || {
      min_peer_distance_m: null,
      nearest_peer_slug: null,
      nearest_peer_name: null,
    };
    const matrix = matrixBySlug.get(poi.slug) || null;

    // Criterion 1: Coords present & Bounding Box
    const hasCoords = typeof poi.lat === "number" && typeof poi.lng === "number";
    const inBbox = hasCoords ? isInsideBbox(poi.lat, poi.lng, poi.slug) : false;
    if (!hasCoords) {
      redFlags.push({
        code: poi.group_flag === "C" ? "GROUP_C_MANUAL_REQUIRED" : "MISSING_COORDS",
        detail:
          poi.group_flag === "C"
            ? "Nhóm C (đang thi công/quy hoạch) — kéo tay về giao lộ mặt đường hiện hữu"
            : "Chưa khớp chắc chắn từ OSM/Mapbox — cần chấm tay trên vệ tinh",
      });
    } else if (!inBbox) {
      redFlags.push({
        code: "OUT_OF_BBOX",
        detail: `Tọa độ (${poi.lat}, ${poi.lng}) nằm ngoài khung giới hạn Hà Nội`,
      });
    }

    // Criterion 2: Snap distance > 50m or waypoint.name differs from frontage road
    let roadCheck = { matched: null, reason: "NO_MATRIX" };
    if (matrix) {
      if (matrix.snap_distance_m !== null && matrix.snap_distance_m > 120) {
        redFlags.push({
          code: "SNAP_GT_120M",
          detail: `Mapbox snap cách ${matrix.snap_distance_m}m (> 120m) — ghim nằm sâu trong khuôn viên/hồ/cầu`,
        });
      } else if (matrix.snap_distance_m !== null && matrix.snap_distance_m > 50) {
        yellowFlags.push({
          code: "SNAP_GT_50M",
          detail: `Mapbox snap cách ${matrix.snap_distance_m}m (> 50m)`,
        });
      }

      roadCheck = roadMatchesWaypoint(matrix.waypoint_name, poi.expected_roads);
      if (roadCheck.matched === false) {
        yellowFlags.push({
          code: "ROAD_MISMATCH",
          detail: `Snap vào "${matrix.waypoint_name}" ≠ mặt tiền dự kiến [${poi.expected_roads.join(", ")}]`,
        });
      }
    }

    // Criterion 3: Peer proximity < 30m
    if (peer.min_peer_distance_m !== null) {
      if (peer.min_peer_distance_m < 5) {
        redFlags.push({
          code: "PEER_DUPLICATE_LT_5M",
          detail: `Trùng ghim (${peer.min_peer_distance_m}m) với "${peer.nearest_peer_name}" (${peer.nearest_peer_slug})`,
        });
      } else if (peer.min_peer_distance_m < 30) {
        yellowFlags.push({
          code: "PEER_TOO_CLOSE_LT_30M",
          detail: `Cách "${peer.nearest_peer_name}" chỉ ${peer.min_peer_distance_m}m (< 30m)`,
        });
      }
    }

    // Criterion 4: duration == null or detour_ratio > 2.2
    let maxDetourRatio = null;
    let hasNullDuration = false;
    if (matrix) {
      const validRatios = [];
      for (const am of matrix.anchors) {
        if (am.duration_s === null || am.driving_distance_m === null) {
          hasNullDuration = true;
        } else if (am.detour_ratio !== null) {
          validRatios.push(am.detour_ratio);
        }
      }
      if (validRatios.length > 0) {
        maxDetourRatio = Math.max(...validRatios);
      }

      if (hasNullDuration) {
        redFlags.push({
          code: "UNROUTABLE_NULL_DURATION",
          detail: "Mapbox Matrix trả về duration = null từ ít nhất 1 điểm neo",
        });
      } else if (maxDetourRatio !== null && maxDetourRatio > 3.0) {
        redFlags.push({
          code: "DETOUR_RATIO_GT_3_0",
          detail: `detour_ratio tối đa = ${maxDetourRatio} (> 3.0 — nghi lệch làn/giữa cầu/đường cụt)`,
        });
      } else if (maxDetourRatio !== null && maxDetourRatio > 2.2) {
        yellowFlags.push({
          code: "DETOUR_RATIO_GT_2_2",
          detail: `detour_ratio tối đa = ${maxDetourRatio} (> 2.2 — kiểm tra đường 1 chiều/vòng cầu)`,
        });
      }
    }

    // Explicit review item requested in handoff brief
    if (poi.slug === "ga-metro-so-2-nam-thang-long") {
      yellowFlags.push({
        code: "EXPLICIT_REVIEW_GA_C1",
        detail: "Hồ sơ bàn giao yêu cầu rà lại tọa độ cũ Ciputra vs Ga C1 Xuân Đỉnh",
      });
    }

    const status = redFlags.length > 0 ? "RED" : yellowFlags.length > 0 ? "YELLOW" : "GREEN";
    stats[status] += 1;

    if (!stats.by_cluster[poi.cluster]) {
      stats.by_cluster[poi.cluster] = { label: poi.cluster_label, total: 0, RED: 0, YELLOW: 0, GREEN: 0 };
    }
    stats.by_cluster[poi.cluster].total += 1;
    stats.by_cluster[poi.cluster][status] += 1;

    const srcKey = poi.coord_source || "null";
    stats.by_coord_source[srcKey] = (stats.by_coord_source[srcKey] || 0) + 1;

    for (const fl of [...redFlags, ...yellowFlags]) {
      stats.by_flag[fl.code] = (stats.by_flag[fl.code] || 0) + 1;
    }

    return {
      ...poi,
      status,
      red_flags: redFlags,
      yellow_flags: yellowFlags,
      verification: {
        in_bbox: inBbox,
        bbox_exception: Boolean(BBOX_EXCEPTIONS[poi.slug]),
        snapped_lat: matrix?.snapped_lat ?? null,
        snapped_lng: matrix?.snapped_lng ?? null,
        snap_distance_m: matrix?.snap_distance_m ?? null,
        waypoint_name: matrix?.waypoint_name ?? "",
        road_match: roadCheck,
        min_peer_distance_m: peer.min_peer_distance_m,
        nearest_peer_slug: peer.nearest_peer_slug,
        nearest_peer_name: peer.nearest_peer_name,
        max_detour_ratio: maxDetourRatio,
        has_null_duration: hasNullDuration,
        anchors: matrix?.anchors ?? [],
        batch_cache_file: matrix?.batch_cache_file ?? null,
      },
    };
  });

  const verifiedOut = path.join(OUTPUT_DIR, "verified.json");
  fs.writeFileSync(
    verifiedOut,
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        hanoi_bbox: HANOI_BBOX,
        bbox_exceptions: BBOX_EXCEPTIONS,
        anchors,
        stats,
        pois: verifiedPois,
      },
      null,
      2
    )
  );

  // Write gitignored inspector runtime config so inspector.html never hardcodes token in Git
  const configOut = path.join(OUTPUT_DIR, "inspector-config.json");
  fs.writeFileSync(
    configOut,
    JSON.stringify(
      {
        mapboxToken: token,
        anchors,
        hanoiBbox: HANOI_BBOX,
        bboxExceptions: BBOX_EXCEPTIONS,
      },
      null,
      2
    )
  );

  console.log("\n[02-verify-mapbox] DONE ->", verifiedOut);
  console.log(JSON.stringify(stats, null, 2));
}

main().catch((err) => {
  console.error("[02-verify-mapbox] FATAL:", err);
  process.exit(1);
});
