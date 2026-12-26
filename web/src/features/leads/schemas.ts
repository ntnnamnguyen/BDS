import { z } from "zod";

import {
  isoDateTimeSchema,
  jsonValueSchema,
  type ListEnvelope,
} from "@/lib/api/schemas";

export const PHONE_DIGITS_REGEX = /^\+?\d{8,15}$/;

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

export const LEAD_INTENTS = [
  "CONSULTATION",
  "WATCHLIST",
  "FINANCIAL_SCENARIO",
  "PROJECT_COMPARISON",
] as const;

export const leadIntentSchema = z.enum(LEAD_INTENTS);
export type LeadIntent = z.infer<typeof leadIntentSchema>;

export const LEAD_INTENT_LABELS: Record<LeadIntent, string> = {
  CONSULTATION: "Tư vấn trực tiếp",
  WATCHLIST: "Theo dõi dự án (Watchlist)",
  FINANCIAL_SCENARIO: "Kịch bản tài chính",
  PROJECT_COMPARISON: "So sánh dự án",
};

export const PREFERRED_CALL_WINDOWS = [
  "Sáng 9–11h",
  "Chiều 14–17h",
  "Tối 19–21h",
] as const;

export const WATCHLIST_TOPICS = [
  "PRICE_UPDATE",
  "LEGAL_MILESTONE",
  "CONSTRUCTION_PROGRESS",
] as const;

export const watchlistTopicSchema = z.enum(WATCHLIST_TOPICS);
export type WatchlistTopic = z.infer<typeof watchlistTopicSchema>;

export const WATCHLIST_TOPIC_LABELS: Record<WatchlistTopic, string> = {
  PRICE_UPDATE: "Bảng giá & Quỹ căn mới",
  LEGAL_MILESTONE: "Cập nhật văn bản pháp lý",
  CONSTRUCTION_PROGRESS: "Tiến độ xây dựng định kỳ",
};

export function getLeadIntentLabel(intent: LeadIntent): string {
  return LEAD_INTENT_LABELS[intent];
}

export function getLeadStatusLabel(status: LeadStatus): string {
  return LEAD_STATUS_LABELS[status];
}

export const createLeadInputSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    phone: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || PHONE_DIGITS_REGEX.test(value),
        "Số điện thoại chưa đúng định dạng.",
      )
      .optional()
      .default(""),
    email: z.string().trim().email().max(254).optional(),
    message: z.string().trim().max(2_000).optional(),
    projectId: z.string().uuid().optional(),
    intent: leadIntentSchema.optional().default("CONSULTATION"),
    watchlistTopics: z.array(watchlistTopicSchema).max(5).optional(),
    interestData: z.record(z.string(), z.unknown()).optional(),
    sourcePath: z.string().max(500).optional(),
    clientRequestId: z.string().max(120).optional(),
  })
  .superRefine((data, ctx) => {
    const hasPhone = PHONE_DIGITS_REGEX.test(data.phone ?? "");
    const hasEmail = Boolean(data.email && data.email.trim().length > 0);
    const isWorkFeedback = data.interestData?.kind === "work_feedback";
    if (data.intent === "WATCHLIST" || isWorkFeedback) {
      if (!hasPhone && !hasEmail) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["email"],
          message: isWorkFeedback
            ? "Vui lòng nhập Email hoặc Số điện thoại/Zalo để nhận phản hồi."
            : "Vui lòng cung cấp Email hoặc Số điện thoại/Zalo để nhận cập nhật.",
        });
      }
      return;
    }

    if (!hasPhone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["phone"],
        message: "Số điện thoại bắt buộc đối với yêu cầu tư vấn.",
      });
    }
  });

export type CreateLeadInput = z.input<typeof createLeadInputSchema>;
export type ParsedCreateLeadInput = z.output<typeof createLeadInputSchema>;

export const subscribeWatchlistInputSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .max(120)
      .optional()
      .transform((value) => (value && value.length >= 2 ? value : "Khách theo dõi dự án")),
    phone: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || PHONE_DIGITS_REGEX.test(value),
        "Số điện thoại/Zalo chưa đúng định dạng.",
      )
      .optional()
      .default(""),
    email: z.string().trim().email().max(254).optional(),
    projectId: z.string().uuid().optional(),
    towerName: z.string().trim().max(120).optional(),
    budgetTier: z.string().trim().max(60).optional(),
    equityBillion: z.number().finite().min(0).max(500).optional(),
    watchlistTopics: z
      .array(watchlistTopicSchema)
      .min(1)
      .max(3)
      .optional()
      .default(["PRICE_UPDATE"]),
    sourcePath: z.string().max(500).optional(),
    clientRequestId: z.string().uuid(),
  })
  .superRefine((data, ctx) => {
    const hasPhone = PHONE_DIGITS_REGEX.test(data.phone ?? "");
    const hasEmail = Boolean(data.email && data.email.trim().length > 0);
    if (!hasPhone && !hasEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Vui lòng nhập Email hoặc Số Zalo/SĐT để nhận thông báo.",
      });
    }
  });

export type SubscribeWatchlistInput = z.output<
  typeof subscribeWatchlistInputSchema
>;

export const submitContactFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Quý khách vui lòng cung cấp đầy đủ Danh xưng và Số điện thoại.")
    .min(2, "Danh xưng quá ngắn, vui lòng kiểm tra lại.")
    .max(120, "Danh xưng tối đa 120 ký tự."),
  phone: z
    .string()
    .trim()
    .transform((value) => value.replace(/[^\d+]/g, ""))
    .refine(
      (value) => value.length > 0,
      "Quý khách vui lòng cung cấp đầy đủ Danh xưng và Số điện thoại.",
    )
    .refine(
      (value) => PHONE_DIGITS_REGEX.test(value),
      "Số điện thoại chưa đúng định dạng, vui lòng kiểm tra lại.",
    ),
  email: z
    .string()
    .trim()
    .email("Email chưa đúng định dạng, vui lòng kiểm tra lại.")
    .max(254, "Email vượt quá độ dài cho phép.")
    .optional(),
  message: z
    .string()
    .trim()
    .max(2_000, "Nội dung trao đổi tối đa 2.000 ký tự.")
    .optional()
    .transform((value) => value || "Khách hàng quan tâm dự án"),
  projectId: z.string().uuid("Mã dự án không hợp lệ.").optional(),
  sourcePath: z.string().max(500).optional(),
  clientRequestId: z
    .string()
    .trim()
    .uuid("Phiên gửi biểu mẫu không hợp lệ, vui lòng tải lại trang."),
});

export type SubmitContactFormInput = z.output<typeof submitContactFormSchema>;

export const submitWorkFeedbackFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Vui lòng nhập họ tên hoặc tên đơn vị (tối thiểu 2 ký tự).")
      .max(120, "Họ tên tối đa 120 ký tự."),
    email: z
      .string()
      .trim()
      .max(254, "Email vượt quá độ dài cho phép.")
      .refine(
        (value) => value === "" || z.string().email().safeParse(value).success,
        "Email chưa đúng định dạng, vui lòng kiểm tra lại.",
      )
      .optional()
      .transform((value) =>
        value && value.trim() ? value.trim().toLowerCase() : undefined,
      ),
    phone: z
      .string()
      .trim()
      .transform((value) => value.replace(/[^\d+]/g, ""))
      .refine(
        (value) => value === "" || PHONE_DIGITS_REGEX.test(value),
        "Số điện thoại/Zalo chưa đúng định dạng, vui lòng kiểm tra lại.",
      )
      .optional()
      .default(""),
    message: z
      .string()
      .trim()
      .min(10, "Vui lòng mô tả ngắn gọn nội dung (tối thiểu 10 ký tự).")
      .max(2_000, "Nội dung tối đa 2.000 ký tự."),
    sourcePath: z.string().max(500).optional(),
    clientRequestId: z
      .string()
      .trim()
      .uuid("Phiên gửi biểu mẫu không hợp lệ, vui lòng tải lại trang."),
  })
  .superRefine((data, ctx) => {
    const hasPhone = PHONE_DIGITS_REGEX.test(data.phone ?? "");
    const hasEmail = Boolean(data.email && data.email.trim().length > 0);
    if (!hasPhone && !hasEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Vui lòng nhập Email hoặc Số điện thoại/Zalo để nhận phản hồi.",
      });
    }
  });

export type SubmitWorkFeedbackFormInput = z.output<
  typeof submitWorkFeedbackFormSchema
>;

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
  intent: leadIntentSchema.optional().default("CONSULTATION"),
  watchlistTopics: z.array(watchlistTopicSchema).nullable().optional().default(null),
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

export type AdminLeadListResponse = ListEnvelope<AdminLead>;

export const adminLeadListQuerySchema = z
  .object({
    page: z.number().int().min(1).optional(),
    limit: z.number().int().min(1).max(100).optional(),
    status: leadStatusSchema.optional(),
    intent: leadIntentSchema.optional(),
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
