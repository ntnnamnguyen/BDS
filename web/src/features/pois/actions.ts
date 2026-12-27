"use server";

import { revalidatePath } from "next/cache";

import {
  bulkImportPoisInputSchema,
  createPoiLandmarkInputSchema,
  poiLandmarkListFilterSchema,
  rankPoiSuggestionsForProject,
  recalculatePoiDistancesInputSchema,
  searchMapboxPlaceInputSchema,
  suggestPoisInputSchema,
  updatePoiLandmarkInputSchema,
  verifyPoiCoordinateInputSchema,
  type BulkImportPoisInput,
  type BulkImportPoisResult,
  type CreatePoiLandmarkInput,
  type MapboxPlaceCandidate,
  type PoiCoordinateVerification,
  type PoiDistanceEstimate,
  type PoiLandmark,
  type PoiLandmarkListFilter,
  type PoiTravelTimeSource,
  type RankedPoiSuggestion,
  type RecalculateProjectPoiDistancesInput,
  type SearchMapboxPlaceInput,
  type SuggestPoisForProjectInput,
  type UpdatePoiLandmarkInput,
  type VerifyPoiCoordinateInput,
} from "@/features/pois/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import {
  getApiErrorMessage,
  isApiError,
  logUnexpectedActionError,
} from "@/lib/api/errors";
import {
  bulkImportPoiLandmarks,
  createPoiLandmark,
  deletePoiLandmark,
  estimateProjectPoiTravelTimes,
  listPoiLandmarks,
  searchPoiPlaceCandidates,
  updatePoiLandmark,
  verifyPoiCoordinateQuality,
} from "@/server/pois/pois.service";

export type PoiActionFailure = {
  success: false;
  error: string;
  code?: string;
};

export type ListPoiLandmarksActionResult =
  | { success: true; data: PoiLandmark[] }
  | PoiActionFailure;

export type MutatePoiLandmarkActionResult =
  | { success: true; data: PoiLandmark }
  | PoiActionFailure;

export type DeletePoiLandmarkActionResult =
  | { success: true; id: string }
  | PoiActionFailure;

export type SuggestPoisForProjectActionResult =
  | {
      success: true;
      data: RankedPoiSuggestion[];
      routingSource: PoiTravelTimeSource;
    }
  | PoiActionFailure;

export type RecalculateProjectPoiDistancesActionResult =
  | { success: true; data: PoiDistanceEstimate[] }
  | PoiActionFailure;

export type VerifyPoiCoordinateActionResult =
  | { success: true; data: PoiCoordinateVerification }
  | PoiActionFailure;

export type SearchPoiPlaceCandidatesActionResult =
  | { success: true; data: MapboxPlaceCandidate[] }
  | PoiActionFailure;

export type BulkImportPoiLandmarksActionResult =
  | { success: true; data: BulkImportPoisResult }
  | PoiActionFailure;

function toActionFailure(
  error: unknown,
  fallback: string,
  context = "poisAction",
): PoiActionFailure {
  logUnexpectedActionError(context, error);
  return {
    success: false,
    error: getApiErrorMessage(error, fallback),
    ...(isApiError(error) && error.code ? { code: error.code } : {}),
  };
}

export async function listPoiLandmarksAction(
  filters?: PoiLandmarkListFilter,
): Promise<ListPoiLandmarksActionResult> {
  try {
    await requireAdminPermission("projects:read");
    const parsed = poiLandmarkListFilterSchema.safeParse(filters ?? {});
    if (!parsed.success) {
      return {
        success: false,
        code: "POI_FILTER_INVALID",
        error: "Bộ lọc tìm kiếm địa điểm không hợp lệ.",
      };
    }

    const data = await listPoiLandmarks(parsed.data);
    return { success: true, data };
  } catch (error: unknown) {
    return toActionFailure(
      error,
      "Không thể tải danh mục địa điểm POI.",
      "listPoiLandmarksAction",
    );
  }
}

export async function createPoiLandmarkAction(
  input: CreatePoiLandmarkInput,
): Promise<MutatePoiLandmarkActionResult> {
  try {
    const actor = await requireAdminPermission("projects:write");
    const parsed = createPoiLandmarkInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        code: "POI_INPUT_INVALID",
        error:
          parsed.error.issues[0]?.message ||
          "Thông tin địa điểm POI không hợp lệ.",
      };
    }

    const data = await createPoiLandmark(parsed.data, actor);
    revalidatePath("/admin/pois");
    return { success: true, data };
  } catch (error: unknown) {
    return toActionFailure(
      error,
      "Không thể tạo địa điểm POI mới.",
      "createPoiLandmarkAction",
    );
  }
}

export async function updatePoiLandmarkAction(
  id: string,
  input: UpdatePoiLandmarkInput,
): Promise<MutatePoiLandmarkActionResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return {
      success: false,
      code: "POI_ID_REQUIRED",
      error: "Thiếu mã địa điểm cần cập nhật.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:write");
    const parsed = updatePoiLandmarkInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        code: "POI_INPUT_INVALID",
        error:
          parsed.error.issues[0]?.message ||
          "Thông tin cập nhật địa điểm POI không hợp lệ.",
      };
    }

    const data = await updatePoiLandmark(cleanId, parsed.data, actor);
    revalidatePath("/admin/pois");
    return { success: true, data };
  } catch (error: unknown) {
    return toActionFailure(
      error,
      "Không thể cập nhật địa điểm POI.",
      "updatePoiLandmarkAction",
    );
  }
}

export async function deletePoiLandmarkAction(
  id: string,
): Promise<DeletePoiLandmarkActionResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return {
      success: false,
      code: "POI_ID_REQUIRED",
      error: "Thiếu mã địa điểm cần xóa.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:write");
    const deleted = await deletePoiLandmark(cleanId, actor);
    revalidatePath("/admin/pois");
    return { success: true, id: deleted.id };
  } catch (error: unknown) {
    return toActionFailure(
      error,
      "Không thể xóa địa điểm POI.",
      "deletePoiLandmarkAction",
    );
  }
}

export async function suggestPoisForProjectAction(
  input: SuggestPoisForProjectInput,
): Promise<SuggestPoisForProjectActionResult> {
  try {
    await requireAdminPermission("projects:read");
    const parsed = suggestPoisInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        code: "POI_SUGGEST_INPUT_INVALID",
        error: "Tọa độ dự án hoặc bán kính gợi ý không hợp lệ.",
      };
    }

    const { lat, lng, maxRadiusKm, limit, useLiveRouting } = parsed.data;
    const landmarks = await listPoiLandmarks();
    const ranked = rankPoiSuggestionsForProject({ lat, lng }, landmarks, {
      maxRadiusKm,
      limit,
    });

    if (!useLiveRouting || ranked.length === 0) {
      return {
        success: true,
        data: ranked.map((entry) => ({ ...entry, source: "estimate" })),
        routingSource: "estimate",
      };
    }

    const estimates = await estimateProjectPoiTravelTimes(
      { lat, lng },
      ranked.map((entry) => ({
        key: entry.landmark.id,
        lat: entry.landmark.lat,
        lng: entry.landmark.lng,
      })),
      { useLiveRouting: true },
    );

    const estimateById = new Map(estimates.map((item) => [item.key, item]));
    let hasMapboxResult = false;
    const enriched: RankedPoiSuggestion[] = ranked.map((entry) => {
      const estimate = estimateById.get(entry.landmark.id);
      if (!estimate) {
        return { ...entry, source: "estimate" };
      }
      if (estimate.source === "mapbox") {
        hasMapboxResult = true;
      }
      return {
        ...entry,
        suggestedValue: estimate.value,
        suggestedUnit: estimate.unit,
        source: estimate.source,
      };
    });

    return {
      success: true,
      data: enriched,
      routingSource: hasMapboxResult ? "mapbox" : "estimate",
    };
  } catch (error: unknown) {
    return toActionFailure(
      error,
      "Không thể tính gợi ý địa điểm quanh dự án.",
      "suggestPoisForProjectAction",
    );
  }
}

export async function recalculateProjectPoiDistancesAction(
  input: RecalculateProjectPoiDistancesInput,
): Promise<RecalculateProjectPoiDistancesActionResult> {
  try {
    await requireAdminPermission("projects:read");
    const parsed = recalculatePoiDistancesInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        code: "POI_RECALCULATE_INPUT_INVALID",
        error: "Danh sách tọa độ điểm kết nối không hợp lệ.",
      };
    }

    const data = await estimateProjectPoiTravelTimes(
      parsed.data.projectCoords,
      parsed.data.items,
      { useLiveRouting: true },
    );

    return { success: true, data };
  } catch (error: unknown) {
    return toActionFailure(
      error,
      "Không thể tính lại khoảng cách/thời gian di chuyển cho các POI.",
      "recalculateProjectPoiDistancesAction",
    );
  }
}

export async function verifyPoiCoordinateAction(
  input: VerifyPoiCoordinateInput,
): Promise<VerifyPoiCoordinateActionResult> {
  try {
    await requireAdminPermission("projects:read");
    const parsed = verifyPoiCoordinateInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        code: "POI_VERIFY_INPUT_INVALID",
        error: "Tọa độ kiểm định không hợp lệ.",
      };
    }

    const data = await verifyPoiCoordinateQuality(parsed.data);
    return { success: true, data };
  } catch (error: unknown) {
    return toActionFailure(
      error,
      "Không thể kiểm định chất lượng tọa độ POI.",
      "verifyPoiCoordinateAction",
    );
  }
}

export async function searchPoiPlaceCandidatesAction(
  input: SearchMapboxPlaceInput,
): Promise<SearchPoiPlaceCandidatesActionResult> {
  try {
    await requireAdminPermission("projects:read");
    const parsed = searchMapboxPlaceInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        code: "POI_PLACE_QUERY_INVALID",
        error:
          parsed.error.issues[0]?.message ||
          "Từ khóa tìm kiếm địa điểm không hợp lệ.",
      };
    }

    const data = await searchPoiPlaceCandidates(parsed.data);
    return { success: true, data };
  } catch (error: unknown) {
    return toActionFailure(
      error,
      "Không thể tìm vị trí trên bản đồ Mapbox.",
      "searchPoiPlaceCandidatesAction",
    );
  }
}

export async function bulkImportPoiLandmarksAction(
  items: BulkImportPoisInput,
): Promise<BulkImportPoiLandmarksActionResult> {
  try {
    const actor = await requireAdminPermission("pois:import");
    const parsed = bulkImportPoisInputSchema.safeParse(items);
    if (!parsed.success) {
      return {
        success: false,
        code: "POI_BULK_IMPORT_INVALID",
        error:
          parsed.error.issues[0]?.message ||
          "Dữ liệu JSON nhập hàng loạt không hợp lệ.",
      };
    }

    const data = await bulkImportPoiLandmarks(parsed.data, actor);
    revalidatePath("/admin/pois");
    return { success: true, data };
  } catch (error: unknown) {
    return toActionFailure(
      error,
      "Không thể nhập hàng loạt danh sách POI.",
      "bulkImportPoiLandmarksAction",
    );
  }
}
