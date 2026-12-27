import dns from "node:dns";
import fs from "node:fs";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PIPELINE_DIR = path.resolve(__dirname, "..");
export const WEB_DIR = path.resolve(PIPELINE_DIR, "..", "..");
export const INPUT_DIR = path.join(PIPELINE_DIR, "input");
export const CACHE_DIR = path.join(PIPELINE_DIR, "cache");
export const OUTPUT_DIR = path.join(PIPELINE_DIR, "output");

export const POI_CATEGORIES = [
  "Giáo dục & Tiện ích",
  "Hạ tầng kết nối",
  "Mua sắm & Giải trí",
  "Y tế & Sức khỏe",
  "Công viên & Cảnh quan",
  "Trung tâm & Hành chính",
];

export const REGIONAL_SLUGS = new Set([
  "ho-hoan-kiem",
  "san-bay-quoc-te-noi-bai",
  "keangnam-landmark-72",
  "ga-ha-noi",
  "bv-bach-mai",
  "trung-tam-trien-lam-viet-nam-co-loa",
]);

export const DEMOTE_REGIONAL_SLUGS = new Set(["lotte-center-lieu-giai"]);

export const BBOX_EXCEPTIONS = {
  "bv-vinmec-ocean-park-2": {
    label: "Hưng Yên (giáp ranh Hà Nội)",
    minLat: 20.90,
    maxLat: 21.00,
    minLng: 105.94,
    maxLng: 106.03,
  },
};

// Covers Hanoi from Hoa Lac (105.53) to Gia Lam/Ocean Park 1 (105.96), Cau Me So (20.86) to Noi Bai (21.23)
export const HANOI_BBOX = {
  minLat: 20.80,
  maxLat: 21.30,
  minLng: 105.48,
  maxLng: 105.968,
};

// Wider search bbox for Overpass/Mapbox queries (includes Hung Yen border for Vinmec OP2)
export const SEARCH_BBOX = {
  minLat: 20.80,
  maxLat: 21.32,
  minLng: 105.45,
  maxLng: 106.03,
};

export const INPUT_FILES = [
  { file: "POI_Hien_Co_0007.csv", cluster: "0007", clusterLabel: "0007 (Hiện có)" },
  { file: "Cum_1_Tay_Tay_Nam.csv", cluster: "cum_1", clusterLabel: "Cụm 1 — Tây & Tây Nam" },
  { file: "Cum_2_Noi_Do_Tay_Ho.csv", cluster: "cum_2", clusterLabel: "Cụm 2 — Nội đô & Tây Hồ" },
  { file: "Cum_3_Dong_Nam.csv", cluster: "cum_3", clusterLabel: "Cụm 3 — Đông & Nam" },
  { file: "Cum_4_Phia_Bac.csv", cluster: "cum_4", clusterLabel: "Cụm 4 — Phía Bắc" },
];

export const SHARED_ADDRESS_PATTERNS = [
  { id: "29-lieu-giai", label: "29 Liễu Giai", regex: /\b29\s+liễu\s+giai\b/i },
  { id: "458-minh-khai", label: "458 Minh Khai", regex: /\b458\s+minh\s+khai\b/i },
  { id: "ocean-park-1", label: "Vinhomes Ocean Park 1", regex: /vinhomes\s+ocean\s+park\s+1\b/i },
  { id: "global-gate", label: "Vinhomes Global Gate", regex: /vinhomes\s+global\s+gate\b/i },
  { id: "1-ton-that-tung", label: "Số 1 Tôn Thất Tùng", regex: /số\s*1\s+tôn\s+thất\s+tùng\b/i },
];

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

export function round6(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Number(value.toFixed(6));
}

export function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i += 1;
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const nonEmpty = rows.filter((r) => r.some((cell) => cell.trim() !== ""));
  if (nonEmpty.length === 0) return [];
  const headers = nonEmpty[0].map((h) => h.trim());
  return nonEmpty.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = (r[idx] ?? "").trim();
    });
    return obj;
  });
}

export function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const content = fs.readFileSync(filePath, "utf8");
  const out = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

export function getMapboxToken() {
  if (process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) {
    return { token: process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN.trim(), source: "process.env" };
  }
  const envLocal = parseEnvFile(path.join(WEB_DIR, ".env.local"));
  if (envLocal.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) {
    return { token: envLocal.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN.trim(), source: "web/.env.local" };
  }
  const envMain = parseEnvFile(path.join(WEB_DIR, ".env"));
  if (envMain.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) {
    return { token: envMain.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN.trim(), source: "web/.env" };
  }
  return { token: null, source: null };
}

export function stripDiacritics(str) {
  return String(str ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export function normalizeText(str) {
  return stripDiacritics(str)
    .toLowerCase()
    .replace(/[–—-]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isInsideBbox(lat, lng, slug) {
  if (typeof lat !== "number" || typeof lng !== "number") return false;
  const exc = BBOX_EXCEPTIONS[slug];
  if (exc) {
    return lat >= exc.minLat && lat <= exc.maxLat && lng >= exc.minLng && lng <= exc.maxLng;
  }
  return (
    lat >= HANOI_BBOX.minLat &&
    lat <= HANOI_BBOX.maxLat &&
    lng >= HANOI_BBOX.minLng &&
    lng <= HANOI_BBOX.maxLng
  );
}

/**
 * Extract the street/road portion of an NQ 1656 address, stripping out new
 * Phường / Xã / Tỉnh / Thành phố segments so Mapbox Search isn't misled by
 * 2-tier administrative ward names not yet indexed globally.
 */
export function extractStreetSegment(address) {
  if (!address) return "";
  const parts = address
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  const kept = [];
  for (const part of parts) {
    if (/^(phường|xã|quận|huyện|thị xã|tỉnh|thành phố|hà nội)\b/i.test(part)) {
      continue;
    }
    if (/^hà nội\b/i.test(part)) continue;
    // Strip trailing parenthetical notes like "(giáp P. Khương Đình)" or "(Khu B thuộc P. Hoàng Mai)"
    const cleaned = part
      .replace(/\((giáp|thuộc|nối|đường dẫn|khu b|bờ|đầu tuyến)[^)]*\)/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned) kept.push(cleaned);
  }
  return kept.join(", ");
}

/**
 * Extract expected primary road tokens for comparing against Mapbox waypoint.name
 */
export function extractExpectedRoads(address) {
  const streetPart = extractStreetSegment(address);
  if (!streetPart) return [];

  // Split by common separators for intersections or alternative road hints
  const rawSegments = streetPart
    .replace(/\([^)]*\)/g, (m) => `, ${m.slice(1, -1)}`)
    .split(/[,–—/]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const roads = [];
  for (const seg of rawSegments) {
    let s = seg
      .replace(/^(số\s*)?\d+[a-z]?(\s*[-–]\s*\d+[a-z]?)?(\/\d+[a-z]?)?\s+/i, "")
      .replace(/^(lô|ô|block|km\s*[\d.,+]+|cổng\s*số\s*\d+|tổ\s*\d+|thôn\s+\S+|ngõ\s*\d+[a-z]?)\s*/gi, "")
      .replace(/^(đường|phố|đại lộ|trục|tuyến|nút giao|giao lộ|đầu cầu|khu đô thị|kđt|khu|cảng hàng không)\s+/gi, "")
      .trim();

    // Remove generic tokens that are not street names
    const norm = normalizeText(s);
    if (!norm || norm.length < 3) continue;
    if (/^(kdt|khu do thi|vinhomes|ciputra|starlake|tay ho tay|duong noi|linh dam|gamuda|trau quy|my dinh|hoa lac|vanh dai)/.test(norm)) {
      if (norm.startsWith("vanh dai")) roads.push(norm);
      continue;
    }
    roads.push(norm);
  }
  return [...new Set(roads)];
}

export function roadMatchesWaypoint(waypointName, expectedRoads) {
  if (!waypointName || !waypointName.trim()) {
    return { matched: null, reason: "EMPTY_WAYPOINT_NAME" };
  }
  if (!expectedRoads || expectedRoads.length === 0) {
    return { matched: null, reason: "NO_SPECIFIC_STREET" };
  }
  const wp = normalizeText(waypointName)
    .replace(/^(duong|pho|dai lo|cau|ngo|ql|quoc lo)\s+/g, "")
    .trim();
  if (!wp || wp.length < 2) {
    return { matched: null, reason: "SHORT_WAYPOINT_NAME" };
  }

  for (const road of expectedRoads) {
    const cleanRoad = road.replace(/^(duong|pho|dai lo|cau|ngo|ql|quoc lo)\s+/g, "").trim();
    if (!cleanRoad || cleanRoad.length < 3) continue;
    if (wp.includes(cleanRoad) || cleanRoad.includes(wp)) {
      return { matched: true, matchedRoad: cleanRoad };
    }
    // Check token overlap for multi-word Vietnamese road names (at least 2 consecutive words or >= 60% words)
    const wpWords = wp.split(" ").filter((w) => w.length >= 2);
    const rWords = cleanRoad.split(" ").filter((w) => w.length >= 2);
    const overlap = rWords.filter((w) => wpWords.includes(w));
    if (rWords.length >= 2 && overlap.length >= Math.min(2, rWords.length)) {
      return { matched: true, matchedRoad: cleanRoad };
    }
  }
  return { matched: false, reason: "WAYPOINT_ROAD_DIFFERS" };
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function configureIPv4Networking() {
  dns.setDefaultResultOrder("ipv4first");
  if (typeof net.setDefaultAutoSelectFamily === "function") {
    net.setDefaultAutoSelectFamily(false);
  }
}

export function httpsRequestIPv4(urlStr, options = {}) {
  const { method = "GET", headers = {}, body = null, timeoutMs = 20000 } = options;
  return new Promise((resolve, reject) => {
    let settled = false;
    const u = new URL(urlStr);
    const reqHeaders = { ...headers };
    if (body !== null && reqHeaders["Content-Length"] === undefined) {
      reqHeaders["Content-Length"] = Buffer.byteLength(body);
    }

    const done = (fn, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      fn(val);
    };

    const req = https.request(
      {
        hostname: u.hostname,
        port: u.port || 443,
        path: u.pathname + u.search,
        method,
        family: 4,
        timeout: timeoutMs,
        headers: reqHeaders,
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("error", (err) => done(reject, err));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          done(resolve, {
            ok: (res.statusCode || 0) >= 200 && (res.statusCode || 0) < 300,
            status: res.statusCode || 0,
            text,
            json: () => JSON.parse(text),
          });
        });
      }
    );

    const hardTimer = setTimeout(() => {
      const err = new Error(`Timeout after ${timeoutMs}ms`);
      err.code = "ETIMEDOUT";
      req.destroy(err);
    }, timeoutMs);

    req.on("timeout", () => {
      const err = new Error(`Socket timeout after ${timeoutMs}ms`);
      err.code = "ETIMEDOUT";
      req.destroy(err);
    });
    req.on("error", (err) => done(reject, err));

    if (body !== null) {
      req.write(body);
    }
    req.end();
  });
}

export function load0007SqlCoords() {
  const sqlPath = path.join(WEB_DIR, "prisma", "migrations", "0007_poi_landmarks.sql");
  if (!fs.existsSync(sqlPath)) return new Map();
  const content = fs.readFileSync(sqlPath, "utf8");
  const map = new Map();
  const re = /\('([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*([0-9.-]+),\s*([0-9.-]+),/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    map.set(m[3], {
      id: m[1],
      lat: Number(m[6]),
      lng: Number(m[7]),
    });
  }
  return map;
}
