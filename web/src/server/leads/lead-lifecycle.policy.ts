import { LeadStatus } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";

export const ALLOWED_LEAD_TRANSITIONS: Record<
  LeadStatus,
  readonly LeadStatus[]
> = {
  [LeadStatus.NEW]: [LeadStatus.CONTACTED, LeadStatus.CANCELLED],
  [LeadStatus.CONTACTED]: [LeadStatus.FOLLOWING, LeadStatus.CANCELLED],
  [LeadStatus.FOLLOWING]: [LeadStatus.CLOSED, LeadStatus.CANCELLED],
  [LeadStatus.CLOSED]: [],
  [LeadStatus.CANCELLED]: [],
};

export const REOPEN_TARGET_STATUSES: readonly LeadStatus[] = [
  LeadStatus.NEW,
  LeadStatus.CONTACTED,
  LeadStatus.FOLLOWING,
];

/**
 * Ensures optimistic concurrency expectation matches the lead's persisted status.
 */
export function assertExpectedLeadStatus(
  currentStatus: LeadStatus,
  expectedStatus?: LeadStatus,
  actionVerb = "cập nhật",
): void {
  if (expectedStatus && expectedStatus !== currentStatus) {
    throw new ApiError(
      `Trạng thái lead đã chuyển sang ${currentStatus}; hãy tải lại trước khi ${actionVerb}.`,
      {
        status: 409,
        code: "LEAD_STATUS_CONFLICT",
        details: { currentStatus },
      },
    );
  }
}

export function resolveLeadStatusTransition(input: {
  currentStatus: LeadStatus;
  nextStatus: LeadStatus;
  expectedStatus?: LeadStatus;
}): LeadStatus {
  assertExpectedLeadStatus(
    input.currentStatus,
    input.expectedStatus,
    "cập nhật",
  );

  if (input.currentStatus === input.nextStatus) {
    return input.nextStatus;
  }

  const allowed = ALLOWED_LEAD_TRANSITIONS[input.currentStatus] ?? [];
  if (!allowed.includes(input.nextStatus)) {
    throw new ApiError(
      `Không thể chuyển trạng thái lead từ ${input.currentStatus} sang ${input.nextStatus}.`,
      {
        status: 400,
        code: "LEAD_TRANSITION_INVALID",
        details: {
          currentStatus: input.currentStatus,
          nextStatus: input.nextStatus,
        },
      },
    );
  }

  return input.nextStatus;
}

export function resolveLeadReopen(input: {
  currentStatus: LeadStatus;
  targetStatus: LeadStatus;
  reason: string;
  expectedStatus?: LeadStatus;
}): { nextStatus: LeadStatus; reason: string } {
  assertExpectedLeadStatus(
    input.currentStatus,
    input.expectedStatus,
    "mở lại",
  );

  if (
    input.currentStatus !== LeadStatus.CLOSED &&
    input.currentStatus !== LeadStatus.CANCELLED
  ) {
    throw new ApiError(
      `Chỉ lead đã chốt hoặc đã hủy mới có thể mở lại (hiện tại: ${input.currentStatus}).`,
      { status: 400, code: "LEAD_TRANSITION_INVALID" },
    );
  }

  if (!REOPEN_TARGET_STATUSES.includes(input.targetStatus)) {
    throw new ApiError(
      `Không thể mở lại lead sang trạng thái ${input.targetStatus}.`,
      { status: 400, code: "LEAD_TRANSITION_INVALID" },
    );
  }

  const trimmedReason = input.reason.trim();
  if (trimmedReason.length < 5) {
    throw new ApiError(
      "Mở lại lead yêu cầu nhập lý do tối thiểu 5 ký tự.",
      { status: 400, code: "LEAD_REOPEN_REASON_REQUIRED" },
    );
  }

  return {
    nextStatus: input.targetStatus,
    reason: trimmedReason,
  };
}
