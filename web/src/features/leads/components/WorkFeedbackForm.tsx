"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitWorkFeedback } from "@/features/leads/actions";
import { LeadMockControls } from "@/features/leads/components/LeadMockControls";
import { TurnstileWidget } from "@/features/leads/components/TurnstileWidget";
import { useLeadFormSubmission } from "@/features/leads/components/use-lead-form-submission";
import { trackAnalyticsEventOnce } from "@/lib/analytics/events";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";

interface WorkFeedbackFormProps {
  mockConfig: LeadMockUiConfig;
}

/** Concise email-first form for data corrections, feedback, and business/work inquiries. */
export function WorkFeedbackForm({ mockConfig }: WorkFeedbackFormProps) {
  const {
    formRef,
    isPending,
    setTurnstileToken,
    turnstileResetCounter,
    isSubmitDisabled,
    handleSubmit,
  } = useLeadFormSubmission({
    sourcePage: "/contact?tab=work",
    action: submitWorkFeedback,
    getSuccessMessage:
      "Đã ghi nhận! Tôi sẽ phản hồi qua Email hoặc Zalo trong 24h làm việc.",
  });

  return (
    <form
      ref={formRef}
      action={handleSubmit}
      className="space-y-5"
      onFocusCapture={() =>
        trackAnalyticsEventOnce("contact_work", "start_lead", {
          source_page: "/contact?tab=work",
        })
      }
    >
      <input type="hidden" name="sourcePath" value="/contact?tab=work" />

      <div className="space-y-1.5">
        <label
          htmlFor="work-feedback-name"
          className="block font-sans text-xs font-medium text-tlc-muted"
        >
          Họ tên / Đơn vị *
        </label>
        <Input
          id="work-feedback-name"
          name="fullName"
          required
          placeholder="Ví dụ: Trần Minh / Phòng Kinh doanh"
          className="h-11 rounded-[4px] border-tlc-border bg-tlc-canvas px-3 text-base text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm dark:border-tlc-border-strong"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="work-feedback-email"
            className="block font-sans text-xs font-medium text-tlc-muted"
          >
            Email (hoặc điền SĐT bên cạnh)
          </label>
          <Input
            id="work-feedback-email"
            name="email"
            type="email"
            placeholder="ten@donvi.vn"
            className="h-11 rounded-[4px] border-tlc-border bg-tlc-canvas px-3 text-base text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm dark:border-tlc-border-strong"
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="work-feedback-phone"
            className="block font-sans text-xs font-medium text-tlc-muted"
          >
            Số điện thoại / Zalo (tuỳ chọn)
          </label>
          <Input
            id="work-feedback-phone"
            name="phone"
            type="tel"
            placeholder="090 ··· ····"
            className="h-11 rounded-[4px] border-tlc-border bg-tlc-canvas px-3 text-base tabular-nums text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm dark:border-tlc-border-strong"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="work-feedback-message"
          className="block font-sans text-xs font-medium text-tlc-muted"
        >
          Nội dung góp ý / Liên hệ công việc *
        </label>
        <Textarea
          id="work-feedback-message"
          name="message"
          required
          minLength={10}
          placeholder="Góp ý sai sót số liệu, cập nhật giỏ hàng/chính sách mới hoặc liên hệ hợp tác..."
          className="min-h-[120px] resize-none rounded-[4px] border-tlc-border bg-tlc-canvas p-3 text-base leading-relaxed text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm dark:border-tlc-border-strong"
        />
      </div>

      <LeadMockControls
        config={mockConfig}
        controlId="work-feedback-mock-outcome"
      />

      <TurnstileWidget
        action="work_feedback"
        resetCounter={turnstileResetCounter}
        onTokenChange={setTurnstileToken}
      />

      <div className="flex gap-3 rounded-[4px] border border-tlc-pine-border bg-tlc-pine-tint p-3.5">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-tlc-pine"
          aria-hidden="true"
        />
        <p className="text-xs leading-relaxed text-tlc-ink">
          Dữ liệu được bảo mật theo{" "}
          <Link
            href="/privacy"
            className="font-semibold text-tlc-pine underline underline-offset-4"
          >
            chính sách bảo mật
          </Link>
          .
        </p>
      </div>

      <Button
        type="submit"
        disabled={isSubmitDisabled}
        className="h-11 w-full cursor-pointer rounded-[4px] bg-tlc-pine text-sm font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
      >
        {isPending ? "Đang gửi..." : "Gửi góp ý & liên hệ"}
        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
