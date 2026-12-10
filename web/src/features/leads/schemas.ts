import { z } from "zod";

import {
  createDataEnvelopeSchema,
  createListEnvelopeSchema,
  isoDateTimeSchema,
  jsonValueSchema,
  type ListEnvelope,
} from "@/lib/api/schemas";

export const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "FOLLOWING",
  "CLOSED",
  "CANCELLED",
] as const;

export const leadStatusSchema = z.enum(LEAD_STATUSES);

export type LeadStatus = z.infer<typeof leadStatusSchema>;

export const ALLOWED_LEAD_TRANSITIONS: Record<
  LeadStatus,
  readonly LeadStatus[]
> = {
  NEW: ["CONTACTED", "CANCELLED"],
  CONTACTED: ["FOLLOWING", "CANCELLED"],
  FOLLOWING: ["CLOSED", "CANCELLED"],
  CLOSED: [],
  CANCELLED: [],
};

export const REOPEN_TARGET_STATUSES = [
  "NEW",
  "CONTACTED",
  "FOLLOWING",
] as const satisfies readonly LeadStatus[];

export const LEAD_PRIORITIES = ["LOW", "NORMAL", "HIGH"] as const;
export const leadPrioritySchema = z.enum(LEAD_PRIORITIES);
export type LeadPriority = z.infer<typeof leadPrioritySchema>;

export const LEAD_PRIORITY_LABELS: Record<LeadPriority, string> = {
  LOW: "Thấp",
  NORMAL: "Bình thường",
  HIGH: "Ưu tiên cao",
};

export const LEAD_FOLLOW_UP_FILTERS = ["overdue", "today", "upcoming"] as const;
export const leadFollowUpFilterSchema = z.enum(LEAD_FOLLOW_UP_FILTERS);
export type LeadFollowUpFilter = z.infer<typeof leadFollowUpFilterSchema>;

export const LEAD_STATUS_LABELS = {
  NEW: "Mới",
  CONTACTED: "Đã liên hệ",
  FOLLOWING: "Đang theo dõi",
  CLOSED: "Đã chốt",
  CANCELLED: "Đã hủy",
} satisfies Record<LeadStatus, string>;

export function getLeadStatusLabel(status: LeadStatus): string {
  return LEAD_STATUS_LABELS[status];
}

export const createLeadInputSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().regex(/^\+?\d{8,15}$/),
  email: z.string().trim().email().max(254).optional(),
  message: z.string().trim().max(2_000).optional(),
  projectId: z.string().uuid().optional(),
  interestData: z.record(z.string(), z.unknown()).optional(),
  sourcePath: z.string().max(500).optional(),
  clientRequestId: z.string().max(120).optional(),
});

export type CreateLeadInput = z.infer<typeof createLeadInputSchema>;

export const leadCreatedSchema = z.object({
  id: z.string().uuid(),
  status: leadStatusSchema,
  createdAt: z.string().optional(),
});

export type LeadCreated = z.infer<typeof leadCreatedSchema>;

export const leadProjectRefSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
});

export type LeadProjectRef = z.output<typeof leadProjectRefSchema>;

export const leadActivitySchema = z.object({
  id: z.string().uuid(),
  leadId: z.string().uuid(),
  actorId: z.string().nullable().optional(),
  actorName: z.string().nullable().optional(),
  action: z.string(),
  fromStatus: leadStatusSchema.nullable().optional(),
  toStatus: leadStatusSchema.nullable().optional(),
  note: z.string().nullable().optional(),
  createdAt: isoDateTimeSchema,
});

export type LeadActivity = z.output<typeof leadActivitySchema>;

export const adminLeadSchema = z.object({
  id: z.string().uuid(),
  legacyCustomerId: z.number().int().nullable().optional(),
  fullName: z.string(),
  phone: z.string(),
  email: z.string().nullable().optional(),
  message: z.string().nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
  project: leadProjectRefSchema.nullable().optional(),
  interestData: jsonValueSchema.optional(),
  sourcePath: z.string().nullable().optional(),
  clientRequestId: z.string().nullable().optional(),
  status: leadStatusSchema,
  priority: leadPrioritySchema.optional().default("NORMAL"),
  assignedTo: z.string().nullable().optional(),
  followUpAt: isoDateTimeSchema.nullable().optional(),
  anonymizedAt: isoDateTimeSchema.nullable().optional(),
  activities: z.array(leadActivitySchema).optional(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema.optional(),
});

export type AdminLead = z.output<typeof adminLeadSchema>;

export const adminLeadPayloadSchema = z
  .union([adminLeadSchema, createDataEnvelopeSchema(adminLeadSchema)])
  .transform((payload) => ("data" in payload ? payload.data : payload));

export const adminLeadListResponseSchema =
  createListEnvelopeSchema(adminLeadSchema);

export type AdminLeadListResponse = ListEnvelope<AdminLead>;

export const adminLeadListQuerySchema = z
  .object({
    page: z.number().int().min(1).optional(),
    limit: z.number().int().min(1).max(100).optional(),
    status: leadStatusSchema.optional(),
    priority: leadPrioritySchema.optional(),
    followUp: leadFollowUpFilterSchema.optional(),
    assignedTo: z.string().max(160).optional(),
    projectId: z.string().uuid().optional(),
    search: z.string().max(160).optional(),
  })
  .strict();

export type AdminLeadListQuery = z.output<typeof adminLeadListQuerySchema>;

export const updateLeadStatusInputSchema = z
  .object({
    status: leadStatusSchema,
    expectedStatus: leadStatusSchema.optional(),
    note: z.string().trim().max(2_000).optional(),
  })
  .strict();

export type UpdateLeadStatusInput = z.output<
  typeof updateLeadStatusInputSchema
>;

export const reopenLeadInputSchema = z
  .object({
    targetStatus: z.enum(REOPEN_TARGET_STATUSES),
    reason: z.string().trim().min(5).max(2_000),
    expectedStatus: leadStatusSchema.optional(),
  })
  .strict();

export type ReopenLeadInput = z.output<typeof reopenLeadInputSchema>;

export const addLeadNoteInputSchema = z
  .object({
    note: z.string().trim().min(2).max(2_000),
  })
  .strict();

export type AddLeadNoteInput = z.output<typeof addLeadNoteInputSchema>;

export const updateLeadFollowUpInputSchema = z
  .object({
    assignedTo: z.string().trim().max(160).nullable().optional(),
    followUpAt: isoDateTimeSchema.nullable().optional(),
    priority: leadPrioritySchema.optional(),
    note: z.string().trim().max(2_000).optional(),
  })
  .strict();

export type UpdateLeadFollowUpInput = z.output<
  typeof updateLeadFollowUpInputSchema
>;

export function parseAdminLeadListQuery(input: unknown): AdminLeadListQuery {
  return adminLeadListQuerySchema.parse(input);
}

export function parseUpdateLeadStatusInput(
  input: unknown,
): UpdateLeadStatusInput {
  return updateLeadStatusInputSchema.parse(input);
}
