import "server-only";

import { calculateCrowFliesMeters } from "@/features/projects/location";
import {
  createPoiLandmarkInputSchema,
  DEFAULT_SEED_POI_LANDMARKS,
  estimateDrivingMinutesFromMeters,
  poiLandmarkListFilterSchema,
  poiLandmarkSchema,
  updatePoiLandmarkInputSchema,
  type CreatePoiLandmarkInput,
  type GeoCoords,
  type PoiDistanceEstimate,
  type PoiLandmark,
  type PoiLandmarkListFilter,
  type UpdatePoiLandmarkInput,
} from "@/features/pois/schemas";
import type { PoiLandmark as PrismaPoiLandmark } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { normalizeNullableText, slugifyVietnamese } from "@/lib/format";
import { withMockFallback } from "@/lib/mock-fallback.server";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { getWorkerEnvString } from "@/server/cloudflare-env";
import { getPrisma } from "@/server/db/prisma";
import {
  hasPrismaCode,
  isPrismaUniqueConstraintError,
  toDiagnosticDatabaseError,
} from "@/server/db/prisma-errors";

const MAPBOX_MATRIX_BASE_URL =
  "https://api.mapbox.com/directions-matrix/v1/mapbox/driving";
const MAPBOX_MATRIX_MAX_DESTINATIONS = 24;
const MAPBOX_MATRIX_TIMEOUT_MS = 4_000;

interface MapboxMatrixResponse {
  code?: string;
  durations?: Array<Array<number | null>>;
  distances?: Array<Array<number | null>>;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function serializePoiLandmark(row: PrismaPoiLandmark): PoiLandmark {
  return poiLandmarkSchema.parse({
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    address: row.address ?? null,
    lat: row.lat,
    lng: row.lng,
    note: row.note ?? null,
    isRegional: row.isRegional,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

function filterPoiLandmarks(
  items: readonly PoiLandmark[],
  filters?: PoiLandmarkListFilter,
): PoiLandmark[] {
  const category = filters?.category?.trim();
  const search = filters?.search ? normalizeSearchText(filters.search) : "";

  return items
    .filter((item) => {
      if (category && item.category !== category) {
        return false;
      }
      if (!search) return true;
      const haystack = normalizeSearchText(
        [item.name, item.slug, item.category, item.address ?? "", item.note ?? ""].join(
          " ",
        ),
      );
      return haystack.includes(search);
    })
    .sort((a, b) => {
      const categoryCmp = a.category.localeCompare(b.category, "vi");
      if (categoryCmp !== 0) return categoryCmp;
      return a.name.localeCompare(b.name, "vi");
    });
}

function rethrowKnownPoiError(error: unknown): never {
  if (error instanceof ApiError) {
    throw error;
  }
  const dbError = toDiagnosticDatabaseError(error);
  if (dbError) throw dbError;
  if (isPrismaUniqueConstraintError(error)) {
    throw new ApiError("Slug địa điểm đã tồn tại trong danh mục.", {
      status: 409,
      code: "POI_SLUG_CONFLICT",
    });
  }
  if (hasPrismaCode(error, "P2025")) {
    throw new ApiError("Không tìm thấy địa điểm trong danh mục.", {
      status: 404,
      code: "POI_NOT_FOUND",
    });
  }
  throw error;
}

async function resolveUniquePoiSlug(baseSlug: string): Promise<string> {
  const prisma = getPrisma();
  const existing = await prisma.poiLandmark.findMany({
    where: { slug: { startsWith: baseSlug } },
    select: { slug: true },
  });
  const taken = new Set(existing.map((row) => row.slug));
  if (!taken.has(baseSlug)) {
    return baseSlug;
  }

  let suffix = 2;
  while (taken.has(`${baseSlug}-${suffix}`)) {
    suffix += 1;
  }
  return `${baseSlug}-${suffix}`;
}

/**
 * Lists shared POI landmarks with optional Vietnamese-friendly search and category filtering.
 * Falls back to `DEFAULT_SEED_POI_LANDMARKS` only in dev mock mode when D1 is empty/unavailable.
 */
export async function listPoiLandmarks(
  rawFilters?: PoiLandmarkListFilter,
): Promise<PoiLandmark[]> {
  const filters = poiLandmarkListFilterSchema.parse(rawFilters ?? {});

  return withMockFallback(
    async () => {
      const prisma = getPrisma();
      const rows = await prisma.poiLandmark.findMany({
        orderBy: [{ category: "asc" }, { name: "asc" }],
      });

      if (rows.length === 0 && isApiMockFallbackEnabled()) {
        return filterPoiLandmarks(DEFAULT_SEED_POI_LANDMARKS, filters);
      }

      const serialized = rows.map(serializePoiLandmark);
      return filterPoiLandmarks(serialized, filters);
    },
    () => filterPoiLandmarks(DEFAULT_SEED_POI_LANDMARKS, filters),
  );
}

/** Creates a shared POI landmark with automatic unique slug generation and audit logging. */
export async function createPoiLandmark(
  rawInput: CreatePoiLandmarkInput,
  actor?: AdminActorProfile,
): Promise<PoiLandmark> {
  const input = createPoiLandmarkInputSchema.parse(rawInput);
  const baseSlug = slugifyVietnamese(input.slug || input.name);
  if (!baseSlug) {
    throw new ApiError("Tên địa điểm không thể tạo slug hợp lệ.", {
      status: 400,
      code: "POI_SLUG_INVALID",
    });
  }

  const prisma = getPrisma();
  try {
    const slug = await resolveUniquePoiSlug(baseSlug);
    const created = await prisma.poiLandmark.create({
      data: {
        name: input.name.trim(),
        slug,
        category: input.category.trim(),
        address: normalizeNullableText(input.address) ?? null,
        lat: input.lat,
        lng: input.lng,
        note: normalizeNullableText(input.note) ?? null,
        isRegional: input.isRegional ?? false,
      },
    });

    const serialized = serializePoiLandmark(created);
    await recordAudit({
      actor,
      action: "POI_LANDMARK_CREATED",
      entityType: "poi_landmark",
      entityId: serialized.id,
      afterState: serialized,
    });

    return serialized;
  } catch (error: unknown) {
    rethrowKnownPoiError(error);
  }
}

/** Updates an existing shared POI landmark and logs before/after state to `audit_logs`. */
export async function updatePoiLandmark(
  id: string,
  rawInput: UpdatePoiLandmarkInput,
  actor?: AdminActorProfile,
): Promise<PoiLandmark> {
  const cleanId = id.trim();
  if (!cleanId) {
    throw new ApiError("Thiếu mã địa điểm cần cập nhật.", {
      status: 400,
      code: "POI_ID_REQUIRED",
    });
  }

  const input = updatePoiLandmarkInputSchema.parse(rawInput);
  const prisma = getPrisma();

  try {
    const existing = await prisma.poiLandmark.findUnique({
      where: { id: cleanId },
    });
    if (!existing) {
      throw new ApiError("Không tìm thấy địa điểm trong danh mục.", {
        status: 404,
        code: "POI_NOT_FOUND",
      });
    }

    let nextSlug: string | undefined;
    if (input.slug !== undefined) {
      nextSlug = slugifyVietnamese(input.slug);
      if (!nextSlug) {
        throw new ApiError("Slug địa điểm không hợp lệ.", {
          status: 400,
          code: "POI_SLUG_INVALID",
        });
      }
    }

    const updated = await prisma.poiLandmark.update({
      where: { id: cleanId },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
        ...(input.category !== undefined
          ? { category: input.category.trim() }
          : {}),
        ...(input.address !== undefined
          ? { address: normalizeNullableText(input.address) ?? null }
          : {}),
        ...(input.lat !== undefined ? { lat: input.lat } : {}),
        ...(input.lng !== undefined ? { lng: input.lng } : {}),
        ...(input.note !== undefined
          ? { note: normalizeNullableText(input.note) ?? null }
          : {}),
        ...(input.isRegional !== undefined
          ? { isRegional: input.isRegional }
          : {}),
      },
    });

    const beforeState = serializePoiLandmark(existing);
    const afterState = serializePoiLandmark(updated);

    await recordAudit({
      actor,
      action: "POI_LANDMARK_UPDATED",
      entityType: "poi_landmark",
      entityId: afterState.id,
      beforeState,
      afterState,
    });

    return afterState;
  } catch (error: unknown) {
    rethrowKnownPoiError(error);
  }
}

/** Deletes a shared POI landmark by id and records an audit trail entry. */
export async function deletePoiLandmark(
  id: string,
  actor?: AdminActorProfile,
): Promise<{ id: string }> {
  const cleanId = id.trim();
  if (!cleanId) {
    throw new ApiError("Thiếu mã địa điểm cần xóa.", {
      status: 400,
      code: "POI_ID_REQUIRED",
    });
  }

  const prisma = getPrisma();
  try {
    const existing = await prisma.poiLandmark.findUnique({
      where: { id: cleanId },
    });
    if (!existing) {
      throw new ApiError("Không tìm thấy địa điểm trong danh mục.", {
        status: 404,
        code: "POI_NOT_FOUND",
      });
    }

    const beforeState = serializePoiLandmark(existing);
    await prisma.poiLandmark.delete({
      where: { id: cleanId },
    });

    await recordAudit({
      actor,
      action: "POI_LANDMARK_DELETED",
      entityType: "poi_landmark",
      entityId: cleanId,
      beforeState,
    });

    return { id: cleanId };
  } catch (error: unknown) {
    rethrowKnownPoiError(error);
  }
}

function resolveMapboxAccessToken(): string {
  return (
    getWorkerEnvString("MAPBOX_ACCESS_TOKEN") ||
    getWorkerEnvString("NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN")
  );
}

function buildFallbackEstimate(
  projectCoords: GeoCoords,
  target: { key: string; lat: number; lng: number },
): PoiDistanceEstimate {
  const distanceMeters = calculateCrowFliesMeters(projectCoords, {
    lat: target.lat,
    lng: target.lng,
  });
  return {
    key: target.key,
    value: String(estimateDrivingMinutesFromMeters(distanceMeters)),
    unit: "min",
    distanceMeters,
    source: "estimate",
  };
}

async function fetchMapboxMatrixChunk(
  projectCoords: GeoCoords,
  chunk: ReadonlyArray<{ key: string; lat: number; lng: number }>,
  token: string,
): Promise<PoiDistanceEstimate[]> {
  const fallbacks = chunk.map((target) =>
    buildFallbackEstimate(projectCoords, target),
  );
  if (chunk.length === 0) return fallbacks;

  const coordString = [projectCoords, ...chunk]
    .map((point) => `${point.lng},${point.lat}`)
    .join(";");
  const destinationsParam = chunk
    .map((_, index) => String(index + 1))
    .join(";");

  const url =
    `${MAPBOX_MATRIX_BASE_URL}/${coordString}` +
    `?sources=0&destinations=${destinationsParam}` +
    `&annotations=duration,distance&access_token=${encodeURIComponent(token)}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    MAPBOX_MATRIX_TIMEOUT_MS,
  );

  try {
    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
    });
    if (!response.ok) {
      return fallbacks;
    }

    const payload = (await response.json()) as MapboxMatrixResponse;
    if (payload.code !== "Ok" || !Array.isArray(payload.durations?.[0])) {
      return fallbacks;
    }

    const durationsRow = payload.durations[0];
    return fallbacks.map((fallback, index) => {
      const durationSeconds = durationsRow[index];
      if (
        typeof durationSeconds !== "number" ||
        !Number.isFinite(durationSeconds) ||
        durationSeconds < 0
      ) {
        return fallback;
      }

      const minutes = Math.max(1, Math.round(durationSeconds / 60));
      return {
        ...fallback,
        value: String(minutes),
        unit: "min",
        source: "mapbox",
      };
    });
  } catch {
    return fallbacks;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Estimates driving travel times from a project coordinate to one or more POI targets.
 * Uses a batched Mapbox Matrix API request (up to 24 destinations per batch, 4s timeout)
 * when a Mapbox token is available, and safely falls back to crow-flies driving estimates.
 */
export async function estimateProjectPoiTravelTimes(
  projectCoords: GeoCoords,
  targets: ReadonlyArray<{ key: string; lat: number; lng: number }>,
  options?: { useLiveRouting?: boolean },
): Promise<PoiDistanceEstimate[]> {
  if (targets.length === 0) return [];

  const token =
    options?.useLiveRouting === false ? "" : resolveMapboxAccessToken();
  if (!token) {
    return targets.map((target) => buildFallbackEstimate(projectCoords, target));
  }

  const results: PoiDistanceEstimate[] = [];
  for (
    let offset = 0;
    offset < targets.length;
    offset += MAPBOX_MATRIX_MAX_DESTINATIONS
  ) {
    const chunk = targets.slice(offset, offset + MAPBOX_MATRIX_MAX_DESTINATIONS);
    const chunkEstimates = await fetchMapboxMatrixChunk(
      projectCoords,
      chunk,
      token,
    );
    results.push(...chunkEstimates);
  }

  return results;
}
