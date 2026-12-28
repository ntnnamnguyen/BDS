import { roundCoordinate6 } from "@/features/pois/coordinate-quality";
import {
  bulkImportPoisInputSchema,
  type BulkImportPoisInput,
} from "@/features/pois/schemas";
import {
  inferPoiStatusFromNote,
  POI_OPERATIONAL_STATUSES,
} from "@/features/pois/visuals";

export {
  buildPoiGeoJsonCollection,
  PEER_POIS_CIRCLE_LAYER_ID,
  PEER_POIS_CORE_LAYER_ID,
  PEER_POIS_LABEL_LAYER_ID,
  PEER_POIS_SOURCE_ID,
  syncPoiCollectionLayers,
  type PoiGeoJsonCollection,
  type PoiGeoJsonFeatureProperties,
} from "@/features/pois/map-layers";

/** Parses a pasted "lat, lng" pair (e.g. copied from Google Maps) into rounded 6-decimal coords. */
export function parseCoordinatePairInput(
  raw: string,
): { lat: number; lng: number } | null {
  const match = raw
    .trim()
    .match(/(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)/);
  if (!match) return null;

  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  return {
    lat: roundCoordinate6(lat),
    lng: roundCoordinate6(lng),
  };
}

/** Normalizes either an array export or `{ pois: [...] }` pipeline master JSON into validated import items. */
export function parseBulkPoiImportJson(rawText: string): {
  items: BulkImportPoisInput | null;
  error: string | null;
} {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return { items: null, error: "Nội dung JSON không hợp lệ (lỗi cú pháp)." };
  }

  const rawArray = Array.isArray(parsedJson)
    ? parsedJson
    : typeof parsedJson === "object" &&
        parsedJson !== null &&
        Array.isArray((parsedJson as { pois?: unknown }).pois)
      ? (parsedJson as { pois: unknown[] }).pois
      : null;

  if (!rawArray) {
    return {
      items: null,
      error: 'JSON phải là mảng POI `[...]` hoặc object `{ "pois": [...] }`.',
    };
  }

  const validStatusSet = new Set<string>(POI_OPERATIONAL_STATUSES);

  const normalized = rawArray.map((entry) => {
    if (typeof entry !== "object" || entry === null) return entry;
    const record = entry as Record<string, unknown>;
    const note = typeof record.note === "string" ? record.note : null;
    const explicitStatus =
      typeof record.status === "string" && validStatusSet.has(record.status)
        ? record.status
        : inferPoiStatusFromNote(note);

    return {
      name: record.name,
      slug:
        typeof record.slug === "string" && record.slug.trim()
          ? record.slug.trim()
          : undefined,
      category: record.category,
      status: explicitStatus,
      address: typeof record.address === "string" ? record.address : null,
      lat: typeof record.lat === "string" ? Number(record.lat) : record.lat,
      lng: typeof record.lng === "string" ? Number(record.lng) : record.lng,
      note,
      isRegional:
        typeof record.isRegional === "boolean"
          ? record.isRegional
          : typeof record.is_regional === "boolean"
            ? record.is_regional
            : false,
    };
  });

  const validated = bulkImportPoisInputSchema.safeParse(normalized);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    const pathLabel = firstIssue?.path?.length
      ? `[${firstIssue.path.join(".")}] `
      : "";
    return {
      items: null,
      error: `${pathLabel}${firstIssue?.message || "Dữ liệu POI không hợp lệ."}`,
    };
  }

  return { items: validated.data, error: null };
}
