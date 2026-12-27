#!/usr/bin/env node
/**
 * Phase 1 — Step 1: 01-fetch-candidates.mjs
 *
 * - Parses 5 read-only CSV inputs (177 POIs) and validates core invariants.
 * - Preserves 47 existing coordinates (with 4-decimal lng recovery from 0007 SQL where CSV rounded to 3 decimals).
 * - Leaves Group C (under construction / planned without existing coords) as null -> RED for manual Inspector placement.
 * - Queries Mapbox Search/Geocoding (POI name + street, NO NQ 1656 ward/commune) and OpenStreetMap Overpass API
 *   (prioritizing entrance=main / barrier=gate / station / hospital / university nodes, rate-limited >= 1250ms, cached per slug).
 * - Auto-flags Group B (wide campuses, existing bridges, parks/lakes, shared-address clusters).
 * - Never invents coordinates; uncertain matches remain null.
 */

import fs from "node:fs";
import path from "node:path";
import {
  CACHE_DIR,
  DEMOTE_REGIONAL_SLUGS,
  INPUT_DIR,
  INPUT_FILES,
  OUTPUT_DIR,
  POI_CATEGORIES,
  REGIONAL_SLUGS,
  SEARCH_BBOX,
  SHARED_ADDRESS_PATTERNS,
  configureIPv4Networking,
  ensureDir,
  extractExpectedRoads,
  extractStreetSegment,
  getMapboxToken,
  haversineMeters,
  httpsRequestIPv4,
  isInsideBbox,
  load0007SqlCoords,
  normalizeText,
  parseCsv,
  round6,
  sleep,
} from "./lib/shared.mjs";

configureIPv4Networking();

const OVERPASS_ENDPOINTS = [
  { url: "https://overpass.kumi.systems/api/interpreter", method: "POST" },
  { url: "https://maps.mail.ru/osm/tools/overpass/api/interpreter", method: "GET" },
  { url: "https://overpass.private.coffee/api/interpreter", method: "POST" },
  { url: "https://overpass-api.de/api/interpreter", method: "POST" },
];
const OVERPASS_RATE_LIMIT_MS = 1300;
let lastOverpassRequestAt = 0;
let overpassRoundRobin = 0;
const endpointCooldownUntil = new Map();

const GROUP_C_NOTE_REGEX = /\[(Đang thi công|Quy hoạch|Đang triển khai|Chuẩn bị triển khai|Đang hoàn thiện)\]/i;

const GENERIC_POI_STOPWORDS = new Set([
  "truong", "thpt", "thcs", "tieu", "hoc", "lien", "cap", "quoc", "te", "chuyen", "song", "ngu",
  "benh", "vien", "da", "khoa", "trung", "uong", "quan", "doi", "bo", "cong", "an",
  "tttm", "to", "hop", "trung", "tam", "thuong", "mai", "toa", "nha", "van", "phong", "cum", "truc",
  "cong", "vien", "ho", "dieu", "hoa", "san", "golf", "khu", "di", "tich", "gia", "dac", "biet",
  "ga", "metro", "tuyen", "ngam", "cau", "dau", "bo", "nut", "giao", "ben", "xe", "ham", "chui",
  "dai", "hoc", "vien", "co", "so", "ha", "noi", "viet", "nam", "giap", "ranh", "du", "an", "moi",
  "thu", "do", "phia", "bac", "dong", "tay", "vanh", "dai", "lo", "cs", "cs2", "va", "tai",
]);

function parseBool(val) {
  return String(val ?? "").trim().toUpperCase() === "TRUE";
}

function parseCoord(val) {
  const s = String(val ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function loadAllPois() {
  const sql0007 = load0007SqlCoords();
  const pois = [];

  for (const src of INPUT_FILES) {
    const filePath = path.join(INPUT_DIR, src.file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing input CSV: ${filePath}`);
    }
    const raw = fs.readFileSync(filePath, "utf8");
    const rows = parseCsv(raw);

    for (const row of rows) {
      const is0007 = src.cluster === "0007";
      const slug = row["slug"];
      const name = row["Tên POI"];
      const category = row["Nhóm (category)"];
      const address = is0007
        ? row["Địa chỉ hành chính mới (cần chuẩn hóa)"]
        : row["Địa chỉ hành chính mới (Hà Nội)"];
      const isRegional = is0007
        ? parseBool(row["is_regional (mới)"])
        : parseBool(row["is_regional"]);
      const note = row["Ghi chú (note)"] || "";
      const reviewNote = is0007 ? "" : row["Ghi chú kiểm duyệt"] || "";
      const coordStatusSheet = is0007 ? "Đã chuẩn hóa" : row["Trạng thái tọa độ"] || "";

      let lat = parseCoord(row["lat"]);
      let lng = parseCoord(row["lng"]);
      let precisionRecoveredFrom0007 = false;

      if (is0007 && sql0007.has(slug) && lat !== null && lng !== null) {
        const orig = sql0007.get(slug);
        if (Math.abs(orig.lat - lat) < 0.001 && Math.abs(orig.lng - lng) < 0.001) {
          if (orig.lng !== lng || orig.lat !== lat) {
            precisionRecoveredFrom0007 = true;
          }
          lat = orig.lat;
          lng = orig.lng;
        }
      }

      pois.push({
        sheet_stt: Number(row["STT"]) || null,
        existing_id: is0007 ? row["ID (DB)"] || null : null,
        cluster: src.cluster,
        cluster_label: src.clusterLabel,
        source_csv: src.file,
        name,
        slug,
        category,
        address,
        is_regional: isRegional,
        note,
        review_note: reviewNote,
        sheet_coord_status: coordStatusSheet,
        lat: lat !== null ? round6(lat) : null,
        lng: lng !== null ? round6(lng) : null,
        coord_source: lat !== null && lng !== null ? "sheet_existing" : null,
        precision_recovered_from_0007: precisionRecoveredFrom0007,
      });
    }
  }

  return pois;
}

function validateReadOnlyInvariants(pois) {
  if (pois.length !== 177) {
    throw new Error(`Expected 177 POIs, got ${pois.length}`);
  }
  const slugSet = new Set();
  const regionalFound = [];
  let existingCount = 0;
  let needCount = 0;

  for (const p of pois) {
    if (!p.slug) throw new Error(`Empty slug for ${p.name}`);
    if (slugSet.has(p.slug)) throw new Error(`Duplicate slug: ${p.slug}`);
    slugSet.add(p.slug);

    if (!POI_CATEGORIES.includes(p.category)) {
      throw new Error(`Invalid category "${p.category}" on slug "${p.slug}"`);
    }
    if (p.is_regional) regionalFound.push(p.slug);
    if (DEMOTE_REGIONAL_SLUGS.has(p.slug) && p.is_regional) {
      throw new Error(`Slug ${p.slug} must have is_regional = false`);
    }
    if (p.lat !== null && p.lng !== null) existingCount += 1;
    else needCount += 1;
  }

  if (regionalFound.length !== REGIONAL_SLUGS.size) {
    throw new Error(`Expected ${REGIONAL_SLUGS.size} regional slugs, got ${regionalFound.length}: ${regionalFound.join(", ")}`);
  }
  for (const s of regionalFound) {
    if (!REGIONAL_SLUGS.has(s)) {
      throw new Error(`Unexpected regional slug: ${s}`);
    }
  }
  if (existingCount !== 47 || needCount !== 130) {
    throw new Error(`Expected 47 existing + 130 need coords, got ${existingCount} + ${needCount}`);
  }
}

function classifyGroups(poi) {
  const isGroupCMarked = GROUP_C_NOTE_REGEX.test(poi.note);
  const groupBReasons = [];

  // Shared-address cluster detection
  let sharedCluster = null;
  for (const pat of SHARED_ADDRESS_PATTERNS) {
    if (pat.regex.test(poi.address) || pat.regex.test(poi.note)) {
      sharedCluster = pat.label;
      groupBReasons.push(`Cụm chung địa chỉ (${pat.label})`);
      break;
    }
  }

  const nameNorm = normalizeText(poi.name);
  const reviewNorm = normalizeText(poi.review_note);

  if (poi.category === "Công viên & Cảnh quan" || /^(cong vien|ho |bien ho|san golf|khu di tich|den )/.test(nameNorm)) {
    groupBReasons.push("Công viên / hồ / khu sinh thái rộng (chấm cổng ô tô, tránh giữa hồ)");
  }
  if (/^cau /.test(nameNorm)) {
    groupBReasons.push("Cầu (chấm đầu dẫn bờ mục tiêu, tránh giữa thân cầu)");
  }
  if (/^(nut giao|ham chui)/.test(nameNorm)) {
    groupBReasons.push("Nút giao / hầm chui (kiểm tra điểm snap ô tô)");
  }
  if (/^(dai hoc|hoc vien|khu cong nghiep|quang truong|cum van phong|truc van phong|trung tam trien lam)/.test(nameNorm)) {
    groupBReasons.push("Khuôn viên rộng / trục đại diện (chấm cổng ô tô chính)");
  }
  if (/1 chieu|khuon vien|giua ho|giua cau|giua mat nuoc|cam o to|han che/.test(reviewNorm)) {
    groupBReasons.push("Lưu ý đặc thù từ Sheet kiểm duyệt");
  }
  if (poi.slug === "ga-metro-so-2-nam-thang-long") {
    groupBReasons.push("Rà lại tọa độ cũ Ciputra vs Ga C1 Xuân Đỉnh");
  }
  if (poi.slug === "bv-vinmec-ocean-park-2") {
    groupBReasons.push("Ngoại lệ giáp ranh Hưng Yên");
  }

  let groupFlag = "A";
  if (isGroupCMarked && poi.coord_source === null) {
    groupFlag = "C";
  } else if (isGroupCMarked && poi.coord_source === "sheet_existing") {
    groupFlag = "C_EXISTING";
  } else if (groupBReasons.length > 0) {
    groupFlag = "B";
  }

  return {
    group_flag: groupFlag,
    is_group_c: isGroupCMarked,
    shared_address_cluster: sharedCluster,
    group_b_reasons: groupBReasons,
  };
}

function buildCleanPoiName(name) {
  return name
    .replace(/\((giáp ranh|Tuyến [^)]+|Đầu bờ [^)]+|Vành đai [^)]+|CS [^)]+|CS2 [^)]+|Cơ sở [^)]+|Mỹ Đình|Xuân Thủy|Tây Hồ Tây|Global Gate|Ocean Park 1|Cổ Loa|THACO|BRG[^)]*|Mê Linh)\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getDistinctiveTokens(name) {
  const norm = normalizeText(name);
  const words = norm.split(" ").filter((w) => w.length >= 2 && !GENERIC_POI_STOPWORDS.has(w));
  if (words.length > 0) return words;
  return norm.split(" ").filter((w) => w.length >= 2);
}

function computeNameSimilarity(poiName, candidateName) {
  if (!candidateName) return 0;
  const pNorm = normalizeText(poiName);
  const cNorm = normalizeText(candidateName);
  if (!pNorm || !cNorm) return 0;
  if (cNorm === pNorm) return 1.0;
  if (cNorm.includes(pNorm)) return 0.9;

  const pDistinct = getDistinctiveTokens(poiName);
  const cDistinct = getDistinctiveTokens(candidateName);
  if (pNorm.includes(cNorm)) {
    const hasDistinctiveMatch = cDistinct.some((t) => pDistinct.includes(t));
    if (hasDistinctiveMatch && cNorm.length >= 6 && cDistinct.length >= Math.min(2, pDistinct.length)) {
      return 0.9;
    }
  }

  const cWords = new Set(cNorm.split(" ").filter((w) => w.length >= 2));
  if (pDistinct.length === 0) return 0;

  let hits = 0;
  for (const tok of pDistinct) {
    if (cWords.has(tok) || cNorm.includes(tok)) hits += 1;
  }
  return hits / pDistinct.length;
}

async function fetchMapboxSearch(poi, token) {
  const cacheDir = path.join(CACHE_DIR, "mapbox_search");
  ensureDir(cacheDir);
  const cacheFile = path.join(cacheDir, `${poi.slug}.json`);
  if (fs.existsSync(cacheFile)) {
    const cached = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
    const hasValidAttempt =
      Array.isArray(cached.attempts) &&
      cached.attempts.some((a) => a.status >= 200 && a.status < 300 && !a.error);
    if (hasValidAttempt) {
      return { data: cached, cached: true, cacheFile };
    }
  }

  const cleanName = buildCleanPoiName(poi.name);
  const streetSeg = extractStreetSegment(poi.address);
  const regionSuffix = poi.slug === "bv-vinmec-ocean-park-2" ? "Hưng Yên" : "Hà Nội";

  const queries = [];
  if (streetSeg) {
    queries.push(`${cleanName}, ${streetSeg}, ${regionSuffix}`);
  }
  queries.push(`${cleanName}, ${regionSuffix}`);
  // Deduplicate queries
  const uniqueQueries = [...new Set(queries)];

  const bboxParam = `${SEARCH_BBOX.minLng},${SEARCH_BBOX.minLat},${SEARCH_BBOX.maxLng},${SEARCH_BBOX.maxLat}`;
  const attempts = [];

  for (const q of uniqueQueries) {
    const url =
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json` +
      `?country=vn&bbox=${bboxParam}&proximity=105.8342,21.0278&language=vi&limit=5&access_token=${encodeURIComponent(token)}`;

    let attemptResult = { query: q, status: null, features: [], error: null };
    for (let retry = 0; retry < 3; retry += 1) {
      try {
        const res = await httpsRequestIPv4(url, { timeoutMs: 15000 });
        attemptResult.status = res.status;
        if (res.ok) {
          const json = res.json();
          attemptResult.features = (json.features || []).map((f) => ({
            id: f.id,
            place_type: f.place_type,
            relevance: f.relevance,
            text: f.text,
            place_name: f.place_name,
            center: f.center,
            properties: f.properties || {},
          }));
          attemptResult.error = null;
          break;
        }
        attemptResult.error = `HTTP ${res.status}`;
        if (res.status === 429 || res.status >= 500) {
          await sleep(600 * (retry + 1));
          continue;
        }
        break;
      } catch (err) {
        attemptResult.error = String(err.code || err.message || err);
        if (err.code === "EAI_AGAIN") {
          throw new Error(`DNS/network unavailable (${err.code}) while querying Mapbox: ${err.message}`);
        }
        await sleep(600 * (retry + 1));
      }
    }
    attempts.push(attemptResult);
    // Stop early if first query yielded a strong POI/address feature
    const hasStrong = attemptResult.features.some(
      (f) => f.relevance >= 0.8 && (f.place_type.includes("poi") || f.place_type.includes("address"))
    );
    if (hasStrong) break;
    await sleep(150);
  }

  const payload = {
    slug: poi.slug,
    fetched_at: new Date().toISOString(),
    attempts,
  };
  fs.writeFileSync(cacheFile, JSON.stringify(payload, null, 2));
  return { data: payload, cached: false, cacheFile };
}

function escapeOverpassRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildOverpassNameRegex(poi) {
  // Prefer parentheses acronym if distinctive (e.g., JIS, ISPH, FTU, NEU, LFAY, BIS)
  const parenMatch = poi.name.match(/\(([A-Za-z0-9\s-]{2,16})\)/);
  const parenTokens = [];
  if (parenMatch) {
    const inner = parenMatch[1].trim();
    if (!/^(tuyen|dau bo|vanh dai|cs|cs2|co so|giap ranh|thaco|brg)/i.test(normalizeText(inner))) {
      parenTokens.push(inner);
    }
  }

  const clean = buildCleanPoiName(poi.name);
  // Strip common prefixes so OSM names match regardless of "Trường THPT ..." vs "..."
  const core = clean
    .replace(/^(Trường|Bệnh viện|Đại học|Học viện|Công viên|Tòa nhà|Tổ hợp|Khu Công nghiệp|Khu Di tích|Trung tâm|Cụm|Trục|Sân Golf|Hồ|Cầu|Nút giao|Ga|Bến xe|TTTM|Vincom Mega Mall|Vincom Center|Vincom Plaza)\s+/i, "")
    .replace(/^(Đa khoa|Quốc tế|Liên cấp|THPT|THCS|Chuyên|Hữu nghị|Trung ương|Quân đội|Văn phòng|Hành chính|Giải trí|Hồ điều hòa)\s+/gi, "")
    .trim();

  const patterns = [];
  if (core.length >= 3) patterns.push(escapeOverpassRegex(core));
  for (const pt of parenTokens) {
    if (pt.length >= 3) patterns.push(escapeOverpassRegex(pt));
  }
  // Also add first 2 distinctive words if core is long
  const words = core.split(/\s+/).filter((w) => w.length >= 2);
  if (words.length >= 3) {
    patterns.push(escapeOverpassRegex(words.slice(0, 2).join(" ")));
  }

  return [...new Set(patterns)].slice(0, 3).join("|");
}

function pickNextOverpassEndpoint(triedUrls) {
  const now = Date.now();
  const len = OVERPASS_ENDPOINTS.length;
  for (let offset = 0; offset < len; offset += 1) {
    const idx = (overpassRoundRobin + offset) % len;
    const ep = OVERPASS_ENDPOINTS[idx];
    if (triedUrls.has(ep.url)) continue;
    const until = endpointCooldownUntil.get(ep.url) || 0;
    if (until <= now) {
      overpassRoundRobin = (idx + 1) % len;
      return ep;
    }
  }
  // All untried endpoints are on cooldown: pick the one with earliest cooldown expiry
  let best = null;
  let bestIdx = 0;
  let bestUntil = Infinity;
  for (let idx = 0; idx < len; idx += 1) {
    const ep = OVERPASS_ENDPOINTS[idx];
    if (triedUrls.has(ep.url)) continue;
    const until = endpointCooldownUntil.get(ep.url) || 0;
    if (until < bestUntil) {
      bestUntil = until;
      best = ep;
      bestIdx = idx;
    }
  }
  if (!best) {
    const idx = overpassRoundRobin % len;
    overpassRoundRobin = (idx + 1) % len;
    return OVERPASS_ENDPOINTS[idx];
  }
  overpassRoundRobin = (bestIdx + 1) % len;
  return best;
}

async function queryOverpassRaw(ql) {
  const errors = [];
  const triedUrls = new Set();

  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (triedUrls.size >= OVERPASS_ENDPOINTS.length) {
      triedUrls.clear();
    }
    const ep = pickNextOverpassEndpoint(triedUrls);
    triedUrls.add(ep.url);

    const cooldownLeft = (endpointCooldownUntil.get(ep.url) || 0) - Date.now();
    if (cooldownLeft > 0) {
      await sleep(Math.min(cooldownLeft, 6000));
    }

    const wait = Math.max(0, OVERPASS_RATE_LIMIT_MS - (Date.now() - lastOverpassRequestAt));
    if (wait > 0) await sleep(wait);

    try {
      const reqOpts =
        ep.method === "GET"
          ? {
              url: `${ep.url}?data=${encodeURIComponent(ql)}`,
              method: "GET",
              headers: {
                "User-Agent": "BDS-Hanoi-POI-Pipeline/1.0 (local-research)",
              },
              timeoutMs: 25000,
            }
          : {
              url: ep.url,
              method: "POST",
              headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "User-Agent": "BDS-Hanoi-POI-Pipeline/1.0 (local-research)",
              },
              body: `data=${encodeURIComponent(ql)}`,
              timeoutMs: 25000,
            };

      const res = await httpsRequestIPv4(reqOpts.url, reqOpts);
      lastOverpassRequestAt = Date.now();

      if (res.ok) {
        let json;
        try {
          json = res.json();
        } catch (parseErr) {
          const msg = `${ep.url}: invalid JSON (${parseErr.message})`;
          errors.push(msg);
          endpointCooldownUntil.set(ep.url, Date.now() + 20000);
          await sleep(1500 * (attempt + 1));
          continue;
        }
        if (json.remark && /runtime error|timed out|out of memory/i.test(json.remark)) {
          const msg = `${ep.url}: Overpass remark: ${json.remark}`;
          errors.push(msg);
          endpointCooldownUntil.set(ep.url, Date.now() + 15000);
          await sleep(1500 * (attempt + 1));
          continue;
        }
        return { ok: true, endpoint: ep.url, status: res.status, elements: json.elements || [] };
      }

      const msg = `${ep.url}: HTTP ${res.status}`;
      errors.push(msg);
      if (res.status === 429) {
        endpointCooldownUntil.set(ep.url, Date.now() + 30000);
        await sleep(3500 + 1500 * attempt);
        continue;
      }
      if (res.status === 504 || res.status >= 500) {
        endpointCooldownUntil.set(ep.url, Date.now() + 20000);
        await sleep(2000 * (attempt + 1));
        continue;
      }
      break;
    } catch (err) {
      lastOverpassRequestAt = Date.now();
      const code = err.code || err.name || "ERR";
      if (code === "EAI_AGAIN") {
        throw new Error(`DNS/network unavailable (${code}) while querying Overpass: ${err.message}`);
      }
      const msg = `${ep.url}: ${code} (${err.message})`;
      errors.push(msg);
      const cooldownMs = code === "ECONNREFUSED" || code === "ENOTFOUND" ? 180000 : 20000;
      endpointCooldownUntil.set(ep.url, Date.now() + cooldownMs);
      await sleep(1500 * (attempt + 1));
    }
  }
  return { ok: false, endpoint: null, status: null, elements: [], error: errors.join(" | ") };
}

async function fetchOverpassForPoi(poi, mapboxHint) {
  const cacheDir = path.join(CACHE_DIR, "overpass");
  ensureDir(cacheDir);
  const cacheFile = path.join(cacheDir, `${poi.slug}.json`);
  if (fs.existsSync(cacheFile)) {
    const cached = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
    const cachedElements = Array.isArray(cached.elements) ? cached.elements : [];
    const hintMovedSignificantly =
      mapboxHint !== null &&
      cachedElements.length === 0 &&
      (!cached.mapbox_hint ||
        haversineMeters(cached.mapbox_hint.lat, cached.mapbox_hint.lng, mapboxHint.lat, mapboxHint.lng) > 500);
    if (cached && cached.ok === true && !hintMovedSignificantly) {
      return { data: cached, cached: true, cacheFile };
    }
  }

  const nameRegex = buildOverpassNameRegex(poi);
  const bboxStr = `${SEARCH_BBOX.minLat},${SEARCH_BBOX.minLng},${SEARCH_BBOX.maxLat},${SEARCH_BBOX.maxLng}`;

  let ql;
  let searchMode;
  if (mapboxHint) {
    searchMode = "around_mapbox_hint";
    const radius = 1400;
    ql = `[out:json][timeout:18];
(
  nwr["name"~"${nameRegex}",i](around:${radius},${mapboxHint.lat},${mapboxHint.lng});
  nwr["name:vi"~"${nameRegex}",i](around:${radius},${mapboxHint.lat},${mapboxHint.lng});
  nwr["alt_name"~"${nameRegex}",i](around:${radius},${mapboxHint.lat},${mapboxHint.lng});
)->.matched;
(
  .matched;
  node(around.matched:180)["entrance"~"main|yes"];
  node(around.matched:180)["barrier"="gate"];
);
out center tags 60;`;
  } else {
    searchMode = "hanoi_bbox_name";
    ql = `[out:json][timeout:18];
(
  nwr["name"~"${nameRegex}",i](${bboxStr});
  nwr["name:vi"~"${nameRegex}",i](${bboxStr});
)->.matched;
(
  .matched;
  node(around.matched:180)["entrance"~"main|yes"];
  node(around.matched:180)["barrier"="gate"];
);
out center tags 40;`;
  }

  const res = await queryOverpassRaw(ql);
  const payload = {
    slug: poi.slug,
    fetched_at: new Date().toISOString(),
    search_mode: searchMode,
    name_regex: nameRegex,
    mapbox_hint: mapboxHint,
    ok: res.ok,
    endpoint: res.endpoint,
    status: res.status,
    error: res.error || null,
    elements: res.elements,
  };
  fs.writeFileSync(cacheFile, JSON.stringify(payload, null, 2));
  return { data: payload, cached: false, cacheFile };
}

function getElementCoords(el) {
  if (typeof el.lat === "number" && typeof el.lon === "number") {
    return { lat: el.lat, lng: el.lon };
  }
  if (el.center && typeof el.center.lat === "number" && typeof el.center.lon === "number") {
    return { lat: el.center.lat, lng: el.center.lon };
  }
  return null;
}

function isPoiCorridorOrNodeType(poi) {
  const norm = normalizeText(poi.name);
  return /^(cau |nut giao|ham chui|cum van phong|truc van phong|ho )/.test(norm);
}

function pickBestMapboxFeature(poi, mapboxData) {
  const expectedRoads = extractExpectedRoads(poi.address);
  const isCorridor = isPoiCorridorOrNodeType(poi);
  const allFeatures = [];

  for (const att of mapboxData.attempts || []) {
    for (const f of att.features || []) {
      if (!Array.isArray(f.center) || f.center.length < 2) continue;
      const [lng, lat] = f.center;
      if (!isInsideBbox(lat, lng, poi.slug)) continue;

      const types = f.place_type || [];
      // Reject overly coarse place/region/district matches
      const isCoarseOnly = types.every((t) =>
        ["country", "region", "postcode", "district", "place", "locality", "neighborhood"].includes(t)
      );
      if (isCoarseOnly) continue;

      const simText = computeNameSimilarity(poi.name, f.text || "");
      const simFull = computeNameSimilarity(poi.name, f.place_name || "");
      const sim = Math.max(simText, simFull * 0.9);

      const placeNorm = normalizeText(f.place_name || "");
      const roadHit = expectedRoads.some((r) => r.length >= 3 && placeNorm.includes(r));

      let score = (f.relevance || 0) * 0.45 + sim * 0.45 + (roadHit ? 0.15 : 0);
      if (types.includes("poi")) score += 0.12;
      else if (types.includes("address")) score += 0.08;
      else if (types.includes("street") && !isCorridor) score -= 0.18;

      allFeatures.push({
        feature: f,
        lat: round6(lat),
        lng: round6(lng),
        sim,
        roadHit,
        types,
        score,
      });
    }
  }

  allFeatures.sort((a, b) => b.score - a.score);
  return allFeatures[0] || null;
}

function pickBestOverpassCandidate(poi, overpassData, mapboxBest) {
  const elements = overpassData?.elements || [];
  if (elements.length === 0) return null;

  const gates = [];
  const namedFeatures = [];

  for (const el of elements) {
    const coords = getElementCoords(el);
    if (!coords || !isInsideBbox(coords.lat, coords.lng, poi.slug)) continue;
    const tags = el.tags || {};

    if (
      el.type === "node" &&
      (tags.entrance === "main" || tags.entrance === "yes" || tags.barrier === "gate") &&
      tags.access !== "private"
    ) {
      gates.push({ el, coords, tags });
    }

    const candidateNames = [tags.name, tags["name:vi"], tags["name:en"], tags.alt_name, tags.short_name].filter(Boolean);
    if (candidateNames.length === 0) continue;

    // Skip pure highway segments unless POI itself is a road/bridge/interchange
    if (tags.highway && !isPoiCorridorOrNodeType(poi) && !tags.amenity && !tags.shop && !tags.building && !tags.leisure) {
      continue;
    }

    let bestSim = 0;
    let matchedName = candidateNames[0];
    for (const cn of candidateNames) {
      const s = computeNameSimilarity(poi.name, cn);
      if (s > bestSim) {
        bestSim = s;
        matchedName = cn;
      }
    }

    if (bestSim < 0.5) continue;

    let categoryBonus = 0;
    if (poi.category === "Y tế & Sức khỏe" && /hospital|clinic/.test(tags.amenity || "")) categoryBonus = 0.2;
    if (poi.category === "Giáo dục & Tiện ích" && /school|university|college/.test(tags.amenity || "")) categoryBonus = 0.2;
    if (poi.category === "Mua sắm & Giải trí" && (/mall|supermarket|department_store/.test(tags.shop || "") || tags.amenity === "marketplace")) categoryBonus = 0.2;
    if (poi.category === "Hạ tầng kết nối" && (tags.railway || tags.public_transport || tags.amenity === "bus_station" || tags.bridge || tags.highway === "motorway_junction")) categoryBonus = 0.2;
    if (poi.category === "Công viên & Cảnh quan" && (tags.leisure === "park" || tags.leisure === "golf_course" || tags.natural === "water" || tags.historic)) categoryBonus = 0.15;

    let proximityBonus = 0;
    if (mapboxBest) {
      const d = haversineMeters(coords.lat, coords.lng, mapboxBest.lat, mapboxBest.lng);
      if (d < 400) proximityBonus = 0.15;
      else if (d < 1200) proximityBonus = 0.08;
      else if (d > 5000) proximityBonus = -0.25;
    }

    const score = bestSim * 0.75 + categoryBonus + proximityBonus + (el.type === "node" ? 0.05 : 0);
    namedFeatures.push({
      el,
      coords,
      tags,
      matchedName,
      bestSim,
      score,
    });
  }

  namedFeatures.sort((a, b) => b.score - a.score);
  const top = namedFeatures[0];
  if (!top || top.score < 0.55) return null;

  // Prefer entrance=main or barrier=gate near the matched feature
  const nearbyGates = gates
    .map((g) => ({
      ...g,
      dist: haversineMeters(g.coords.lat, g.coords.lng, top.coords.lat, top.coords.lng),
      isMain: g.tags.entrance === "main" || /chính|main/i.test(g.tags.name || ""),
    }))
    .filter((g) => g.dist <= 220)
    .sort((a, b) => (b.isMain - a.isMain) || a.dist - b.dist);

  if (nearbyGates.length > 0 && !isPoiCorridorOrNodeType(poi)) {
    const gate = nearbyGates[0];
    return {
      lat: round6(gate.coords.lat),
      lng: round6(gate.coords.lng),
      coord_source: "osm_overpass",
      osm_match_kind: gate.isMain ? "entrance_main" : "entrance_or_gate",
      osm_id: `${gate.el.type}/${gate.el.id}`,
      matched_feature_id: `${top.el.type}/${top.el.id}`,
      matched_name: top.matchedName,
      confidence: Number(Math.min(0.99, top.score + 0.08).toFixed(3)),
    };
  }

  return {
    lat: round6(top.coords.lat),
    lng: round6(top.coords.lng),
    coord_source: "osm_overpass",
    osm_match_kind: top.el.type === "node" ? "feature_node" : "feature_center",
    osm_id: `${top.el.type}/${top.el.id}`,
    matched_feature_id: `${top.el.type}/${top.el.id}`,
    matched_name: top.matchedName,
    confidence: Number(Math.min(0.98, top.score).toFixed(3)),
  };
}

async function main() {
  ensureDir(CACHE_DIR);
  ensureDir(OUTPUT_DIR);

  const { token, source: tokenSource } = getMapboxToken();
  if (!token) {
    throw new Error("NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN not found in process.env, web/.env.local, or web/.env");
  }
  console.log(`[01-fetch-candidates] Mapbox token loaded from: ${tokenSource}`);

  const pois = loadAllPois();
  validateReadOnlyInvariants(pois);
  console.log(`[01-fetch-candidates] Validated 177 POIs (47 existing, 130 need coords, 6 regional).`);

  const stats = {
    total: pois.length,
    sheet_existing: 0,
    group_c_skipped: 0,
    osm_overpass: 0,
    mapbox_search: 0,
    unresolved_null: 0,
    group_b_flagged: 0,
    overpass_live_calls: 0,
    overpass_cache_hits: 0,
    mapbox_live_calls: 0,
    mapbox_cache_hits: 0,
  };

  const results = [];

  for (let i = 0; i < pois.length; i += 1) {
    const poi = pois[i];
    const groups = classifyGroups(poi);
    if (groups.group_flag === "B") stats.group_b_flagged += 1;

    const record = {
      ...poi,
      ...groups,
      expected_roads: extractExpectedRoads(poi.address),
      api_log_refs: {},
      selection_reason: null,
      matched_name: null,
      candidate_confidence: null,
    };

    if (poi.coord_source === "sheet_existing") {
      stats.sheet_existing += 1;
      record.selection_reason = poi.precision_recovered_from_0007
        ? "sheet_existing (restored 4-decimal precision from 0007 SQL)"
        : "sheet_existing";
      results.push(record);
      continue;
    }

    if (groups.group_flag === "C") {
      stats.group_c_skipped += 1;
      record.lat = null;
      record.lng = null;
      record.coord_source = null;
      record.selection_reason = "group_c_planned_or_under_construction (manual placement required)";
      results.push(record);
      continue;
    }

    // Geocodable POI: fetch Mapbox Search + Overpass API (both cached per slug)
    const mb = await fetchMapboxSearch(poi, token);
    if (mb.cached) stats.mapbox_cache_hits += 1;
    else stats.mapbox_live_calls += 1;
    record.api_log_refs.mapbox_search = path.relative(OUTPUT_DIR, mb.cacheFile);

    const mbBest = pickBestMapboxFeature(poi, mb.data);
    const mbHint = mbBest ? { lat: mbBest.lat, lng: mbBest.lng } : null;

    const ov = await fetchOverpassForPoi(poi, mbHint);
    if (ov.cached) stats.overpass_cache_hits += 1;
    else stats.overpass_live_calls += 1;
    record.api_log_refs.osm_overpass = path.relative(OUTPUT_DIR, ov.cacheFile);

    const ovBest = pickBestOverpassCandidate(poi, ov.data, mbBest);

    // Decision hierarchy:
    // 1. Overpass entrance/gate or high-confidence OSM node/center
    // 2. Mapbox Search POI/address with strong similarity or street match
    // 3. Otherwise null (RED)
    if (ovBest && (ovBest.osm_match_kind.startsWith("entrance") || ovBest.confidence >= 0.65)) {
      record.lat = ovBest.lat;
      record.lng = ovBest.lng;
      record.coord_source = "osm_overpass";
      record.matched_name = ovBest.matched_name;
      record.candidate_confidence = ovBest.confidence;
      record.selection_reason = `osm_overpass:${ovBest.osm_match_kind} (${ovBest.osm_id})`;
      stats.osm_overpass += 1;
    } else if (
      mbBest &&
      (mbBest.sim >= 0.5 || (mbBest.roadHit && mbBest.feature.relevance >= 0.72) || (mbBest.types.includes("poi") && mbBest.feature.relevance >= 0.8))
    ) {
      record.lat = mbBest.lat;
      record.lng = mbBest.lng;
      record.coord_source = "mapbox_search";
      record.matched_name = mbBest.feature.place_name;
      record.candidate_confidence = Number(mbBest.score.toFixed(3));
      record.selection_reason = `mapbox_search:${mbBest.types.join("/")} (rel=${mbBest.feature.relevance}, sim=${mbBest.sim.toFixed(2)})`;
      stats.mapbox_search += 1;
    } else if (ovBest) {
      record.lat = ovBest.lat;
      record.lng = ovBest.lng;
      record.coord_source = "osm_overpass";
      record.matched_name = ovBest.matched_name;
      record.candidate_confidence = ovBest.confidence;
      record.selection_reason = `osm_overpass_fallback:${ovBest.osm_match_kind} (${ovBest.osm_id})`;
      stats.osm_overpass += 1;
    } else {
      record.lat = null;
      record.lng = null;
      record.coord_source = null;
      record.selection_reason = "no_confident_api_match (left null for Inspector)";
      stats.unresolved_null += 1;
    }

    if ((i + 1) % 15 === 0 || i === pois.length - 1) {
      console.log(
        `[01-fetch-candidates] Progress ${i + 1}/${pois.length} | osm=${stats.osm_overpass} mapbox=${stats.mapbox_search} null=${stats.unresolved_null} groupC=${stats.group_c_skipped}`
      );
    }

    results.push(record);
  }

  const outPath = path.join(OUTPUT_DIR, "candidates.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        stats,
        pois: results,
      },
      null,
      2
    )
  );

  console.log("\n[01-fetch-candidates] DONE ->", outPath);
  console.log(JSON.stringify(stats, null, 2));
}

main().catch((err) => {
  console.error("[01-fetch-candidates] FATAL:", err);
  process.exit(1);
});
