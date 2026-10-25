import "server-only";

import {
  adminLeadListResponseSchema,
  adminLeadPayloadSchema,
  parseAdminLeadListQuery,
  parseUpdateLeadStatusInput,
  type AdminLead,
  type AdminLeadListQuery,
  type AdminLeadListResponse,
  type LeadStatus,
  type UpdateLeadStatusInput,
} from "@/features/leads/schemas";
import { apiRequest } from "@/lib/api/client.server";
import { decodeApiResponse } from "@/lib/api/decode";
import { ApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { MOCK_ADMIN_LEADS } from "@/lib/mocks/leads";

const mockLeadStatusOverrides = new Map<string, LeadStatus>();

function getMockAdminLeads(
  source: readonly AdminLead[],
  query: AdminLeadListQuery,
): AdminLeadListResponse {
  let leads = source.map((lead) => {
    const overrideStatus = mockLeadStatusOverrides.get(lead.id);
    return overrideStatus ? { ...lead, status: overrideStatus } : lead;
  });

  if (query.status) {
    leads = leads.filter((lead) => lead.status === query.status);
  }

  if (query.projectId) {
    leads = leads.filter((lead) => lead.projectId === query.projectId);
  }

  if (query.search) {
    const search = query.search.toLocaleLowerCase("vi");
    leads = leads.filter((lead) =>
      [lead.fullName, lead.phone, lead.email, lead.project?.name, lead.message]
        .filter((value): value is string => typeof value === "string")
        .some((value) => value.toLocaleLowerCase("vi").includes(search)),
    );
  }

  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const start = (page - 1) * limit;
  const data = leads.slice(start, start + limit);

  return {
    data,
    meta: {
      page,
      limit,
      total: leads.length,
      totalPages: Math.max(1, Math.ceil(leads.length / limit)),
    },
  };
}

function buildAdminLeadQuery(query: AdminLeadListQuery): string {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.status) params.set("status", query.status);
  if (query.projectId) params.set("projectId", query.projectId);
  if (query.search) params.set("search", query.search);

  const queryString = params.toString();
  return queryString ? `?${queryString}` : "";
}

function decodeAdminLeadList(payload: unknown): AdminLeadListResponse {
  return decodeApiResponse(
    adminLeadListResponseSchema,
    payload,
    "danh sách khách hàng tiềm năng",
  );
}

function decodeAdminLead(payload: unknown): AdminLead {
  return decodeApiResponse(
    adminLeadPayloadSchema,
    payload,
    "khách hàng tiềm năng",
  );
}

export async function getAdminLeads(
  query: AdminLeadListQuery = {},
): Promise<AdminLeadListResponse> {
  const parsedQuery = parseAdminLeadListQuery(query);

  if (isApiMockFallbackEnabled()) {
    return getMockAdminLeads(MOCK_ADMIN_LEADS, parsedQuery);
  }

  const payload = await apiRequest(
    `/admin/leads${buildAdminLeadQuery(parsedQuery)}`,
    {
      admin: true,
      cache: "no-store",
    },
  );
  return decodeAdminLeadList(payload);
}

export async function updateAdminLeadStatus(
  id: string,
  input: UpdateLeadStatusInput,
): Promise<AdminLead> {
  const validatedInput = parseUpdateLeadStatusInput(input);

  if (isApiMockFallbackEnabled()) {
    const existing = MOCK_ADMIN_LEADS.find((lead) => lead.id === id);
    if (!existing) {
      throw new ApiError("Không tìm thấy lead mock cần cập nhật.", {
        status: 404,
        code: "MOCK_ADMIN_LEAD_NOT_FOUND",
      });
    }

    mockLeadStatusOverrides.set(id, validatedInput.status);
    return {
      ...existing,
      status: validatedInput.status,
      updatedAt: new Date().toISOString(),
    };
  }

  const payload = await apiRequest(
    `/admin/leads/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      admin: true,
      cache: "no-store",
      body: validatedInput,
    },
  );
  return decodeAdminLead(payload);
}

