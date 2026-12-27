import {
  type GeoCoords,
  type PoiAnchorMetric,
  type PoiCoordinateCheckStatus,
  type PoiCoordinateFlag,
  type PoiCoordinateVerification,
  type PoiTravelTimeSource,
} from "@/features/pois/schemas";
import { calculateCrowFliesMeters } from "@/features/projects/location";
import { normalizeVietnameseText } from "@/lib/format";

export const HANOI_POI_BOUNDS = {
  minLat: 20.8,
  maxLat: 21.32,
  minLng: 105.45,
  maxLng: 106.03,
} as const;

export interface VerificationAnchorPoint {
  slug: string;
  name: string;
  lat: number;
  lng: number;
}

export const DEFAULT_VERIFICATION_ANCHORS: readonly VerificationAnchorPoint[] = [
  {
    slug: "ho-hoan-kiem",
    name: "Hồ Hoàn Kiếm",
    lat: 21.029155,
    lng: 105.853492,
  },
  {
    slug: "keangnam-landmark-72",
    name: "Keangnam Landmark 72",
    lat: 21.017044,
    lng: 105.783684,
  },
  {
    slug: "dai-hoc-vinuni",
    name: "Ocean Park 1",
    lat: 20.989262,
    lng: 105.945309,
  },
] as const;

export function roundCoordinate6(value: number): number {
  return Number(value.toFixed(6));
}

export function isInsideSuggestedHanoiBounds(coords: GeoCoords): boolean {
  return (
    coords.lat >= HANOI_POI_BOUNDS.minLat &&
    coords.lat <= HANOI_POI_BOUNDS.maxLat &&
    coords.lng >= HANOI_POI_BOUNDS.minLng &&
    coords.lng <= HANOI_POI_BOUNDS.maxLng
  );
}

export function findNearestPeerPoi(
  coords: GeoCoords,
  peers: ReadonlyArray<{
    id: string;
    name: string;
    slug: string;
    lat: number;
    lng: number;
  }>,
  excludeId?: string,
): PoiCoordinateVerification["nearestPeer"] {
  let nearest: PoiCoordinateVerification["nearestPeer"] = null;

  for (const peer of peers) {
    if (excludeId && peer.id === excludeId) continue;
    const distanceMeters = calculateCrowFliesMeters(coords, {
      lat: peer.lat,
      lng: peer.lng,
    });
    if (!nearest || distanceMeters < nearest.distanceMeters) {
      nearest = {
        id: peer.id,
        name: peer.name,
        slug: peer.slug,
        distanceMeters,
      };
    }
  }

  return nearest;
}

function normalizeRoadToken(value: string): string {
  return normalizeVietnameseText(value)
    .replace(/[–—-]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Extracts street/road segments from a Vietnamese administrative address for snap comparison. */
export function extractExpectedRoadTokens(
  address: string | null | undefined,
): string[] {
  if (!address?.trim()) return [];

  const streetSegments = address
    .split(",")
    .map((part) => part.trim())
    .filter(
      (part) =>
        part &&
        !/^(phường|xã|quận|huyện|thị xã|tỉnh|thành phố|hà nội)\b/i.test(part),
    );

  const tokens: string[] = [];
  for (const segment of streetSegments) {
    const cleaned = segment
      .replace(/^(số\s*)?\d+[a-z]?(\s*[-–]\s*\d+[a-z]?)?(\/\d+[a-z]?)?\s+/i, "")
      .replace(
        /^(lô|ô|block|km\s*[\d.,+]+|cổng\s*số\s*\d+|tổ\s*\d+|thôn\s+\S+|ngõ\s*\d+[a-z]?)\s*/gi,
        "",
      )
      .replace(
        /^(đường|phố|đại lộ|trục|tuyến|nút giao|giao lộ|đầu cầu|khu đô thị|kđt|khu|cảng hàng không)\s+/gi,
        "",
      )
      .trim();
    const norm = normalizeRoadToken(cleaned);
    if (!norm || norm.length < 3) continue;
    if (/^(kdt|khu do thi|vinhomes|ciputra|starlake)\b/.test(norm)) continue;
    tokens.push(norm);
  }

  return [...new Set(tokens)];
}

export function doesWaypointMatchAddress(
  waypointName: string,
  address: string | null | undefined,
): boolean | null {
  const expectedRoads = extractExpectedRoadTokens(address);
  if (!waypointName.trim() || expectedRoads.length === 0) return null;

  const wp = normalizeRoadToken(waypointName)
    .replace(/^(duong|pho|dai lo|cau|ngo|ql|quoc lo)\s+/g, "")
    .trim();
  if (wp.length < 2) return null;

  for (const road of expectedRoads) {
    const cleanRoad = road
      .replace(/^(duong|pho|dai lo|cau|ngo|ql|quoc lo)\s+/g, "")
      .trim();
    if (cleanRoad.length < 3) continue;
    if (wp.includes(cleanRoad) || cleanRoad.includes(wp)) return true;

    const wpWords = wp.split(" ").filter((w) => w.length >= 2);
    const roadWords = cleanRoad.split(" ").filter((w) => w.length >= 2);
    const overlap = roadWords.filter((w) => wpWords.includes(w));
    if (roadWords.length >= 2 && overlap.length >= Math.min(2, roadWords.length)) {
      return true;
    }
  }

  return false;
}

export function evaluatePoiCoordinateQuality(params: {
  coords: GeoCoords;
  address?: string | null;
  nearestPeer: PoiCoordinateVerification["nearestPeer"];
  snappedCoords: GeoCoords | null;
  waypointName: string;
  anchorMetrics: PoiAnchorMetric[];
  hasNullDuration: boolean;
  routingSource: PoiTravelTimeSource;
}): PoiCoordinateVerification {
  const flags: PoiCoordinateFlag[] = [];
  const inSuggestedBounds = isInsideSuggestedHanoiBounds(params.coords);

  if (!inSuggestedBounds) {
    flags.push({
      level: "YELLOW",
      code: "OUT_OF_HANOI_BOUNDS",
      message:
        "Tọa độ nằm ngoài khung Hà Nội/giáp ranh mặc định — kiểm tra lại nếu không chủ ý mở rộng sang tỉnh khác.",
    });
  }

  if (params.nearestPeer) {
    if (params.nearestPeer.distanceMeters < 5) {
      flags.push({
        level: "RED",
        code: "PEER_DUPLICATE_LT_5M",
        message: `Trùng vị trí (${params.nearestPeer.distanceMeters}m) với "${params.nearestPeer.name}".`,
      });
    } else if (params.nearestPeer.distanceMeters < 30) {
      flags.push({
        level: "YELLOW",
        code: "PEER_TOO_CLOSE_LT_30M",
        message: `Cách "${params.nearestPeer.name}" chỉ ${params.nearestPeer.distanceMeters}m (< 30m).`,
      });
    }
  }

  const snapDistanceMeters = params.snappedCoords
    ? calculateCrowFliesMeters(params.coords, params.snappedCoords)
    : null;

  if (snapDistanceMeters !== null) {
    if (snapDistanceMeters > 120) {
      flags.push({
        level: "RED",
        code: "SNAP_GT_120M",
        message: `Mapbox snap cách mặt đường ${snapDistanceMeters}m (> 120m) — ghim có thể nằm sâu trong khuôn viên/hồ.`,
      });
    } else if (snapDistanceMeters > 50) {
      flags.push({
        level: "YELLOW",
        code: "SNAP_GT_50M",
        message: `Mapbox snap cách mặt đường ${snapDistanceMeters}m (> 50m).`,
      });
    }
  }

  const roadMatch = doesWaypointMatchAddress(params.waypointName, params.address);
  if (roadMatch === false) {
    flags.push({
      level: "YELLOW",
      code: "ROAD_MISMATCH",
      message: `Đường snap "${params.waypointName}" khác địa chỉ dự kiến.`,
    });
  }

  const ratios = params.anchorMetrics
    .map((m) => m.detourRatio)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const maxDetourRatio = ratios.length > 0 ? Math.max(...ratios) : null;

  if (params.hasNullDuration) {
    flags.push({
      level: "RED",
      code: "UNROUTABLE_NULL_DURATION",
      message: "Mapbox Matrix không tìm được đường lái xe từ ít nhất 1 điểm neo.",
    });
  } else if (maxDetourRatio !== null) {
    if (maxDetourRatio > 3.0) {
      flags.push({
        level: "RED",
        code: "DETOUR_RATIO_GT_3_0",
        message: `Tỷ lệ vòng đường (detour) = ${maxDetourRatio} (> 3.0 — nghi lệch làn hoặc giữa cầu).`,
      });
    } else if (maxDetourRatio > 2.2) {
      flags.push({
        level: "YELLOW",
        code: "DETOUR_RATIO_GT_2_2",
        message: `Tỷ lệ vòng đường (detour) = ${maxDetourRatio} (> 2.2 — lưu ý đường 1 chiều/vòng cầu).`,
      });
    }
  }

  let status: PoiCoordinateCheckStatus = "GREEN";
  if (flags.some((f) => f.level === "RED")) {
    status = "RED";
  } else if (flags.some((f) => f.level === "YELLOW")) {
    status = "YELLOW";
  }

  return {
    status,
    inSuggestedBounds,
    snappedLat: params.snappedCoords ? roundCoordinate6(params.snappedCoords.lat) : null,
    snappedLng: params.snappedCoords ? roundCoordinate6(params.snappedCoords.lng) : null,
    snapDistanceMeters,
    waypointName: params.waypointName,
    maxDetourRatio,
    nearestPeer: params.nearestPeer,
    anchorMetrics: params.anchorMetrics,
    routingSource: params.routingSource,
    flags,
  };
}
