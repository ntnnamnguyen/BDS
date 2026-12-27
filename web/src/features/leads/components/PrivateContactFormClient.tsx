"use client";

import Link from "next/link";
import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  LuxuryButton,
  type LuxuryButtonFit,
  type LuxuryButtonSize,
} from "@/components/ui/luxury-button";
import { submitContact } from "@/features/leads/actions";
import {
  ContactChannelSelector,
  type ContactChannelPreference,
} from "@/features/leads/components/ContactChannelSelector";
import { LeadMockControls } from "@/features/leads/components/LeadMockControls";
import { TurnstileWidget } from "@/features/leads/components/TurnstileWidget";
import { useLeadFormSubmission } from "@/features/leads/components/use-lead-form-submission";
import { PREFERRED_CALL_WINDOWS } from "@/features/leads/constants";
import { trackAnalyticsEventOnce } from "@/lib/analytics/events";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";

export type LeadInterestPrimitive = string | number | boolean | null;

interface PrivateContactFormClientProps {
  mockConfig: LeadMockUiConfig;
  projectId?: string;
  sourcePath?: string;
  interestData?: Record<string, LeadInterestPrimitive>;
  scenarioSummary?: string;
  defaultMessage?: string;
  triggerLabel?: string;
  triggerVariant?: "primary" | "outline" | "ghost";
  triggerSize?: LuxuryButtonSize;
  triggerFit?: LuxuryButtonFit;
  triggerClassName?: string;
}

export function PrivateContactFormClient({
  mockConfig,
  projectId,
  sourcePath,
  interestData,
  scenarioSummary,
  defaultMessage,
  triggerLabel = "Trao đổi 1-1",
  triggerVariant = "primary",
  triggerSize = "lg",
  triggerFit = "nowrap",
  triggerClassName,
}: PrivateContactFormClientProps) {
  const [open, setOpen] = useState(false);
  const [contactChannel, setContactChannel] =
    useState<ContactChannelPreference>("ZALO_PDF_ONLY");
  const [callWindow, setCallWindow] = useState<string>(PREFERRED_CALL_WINDOWS[1]);
  const [messageValue, setMessageValue] = useState(defaultMessage ?? "");
  const [messageEdited, setMessageEdited] = useState(false);

  const {
    formRef,
    isPending,
    setTurnstileToken,
    turnstileResetCounter,
    isSubmitDisabled,
    handleSubmit,
  } = useLeadFormSubmission({
    sourcePage: sourcePath || "/projects",
    action: submitContact,
    getSuccessMessage: () =>
      contactChannel === "ZALO_PDF_ONLY"
        ? "Đã ghi nhận! Tôi sẽ gửi bảng tính qua Zalo và không gọi điện làm phiền."
        : `Đã ghi nhận lịch hẹn trao đổi 15 phút (${callWindow}).`,
    prepareFormData: (formData) => {
      const mergedInterestData: Record<string, LeadInterestPrimitive> = {
        ...(interestData ?? {}),
        preferredContactChannel: contactChannel,
        ...(contactChannel === "CALL_SCHEDULED"
          ? { preferredCallWindow: callWindow }
          : {}),
      };
      formData.set("interestData", JSON.stringify(mergedInterestData));
    },
    onSuccess: () => {
      setMessageValue(defaultMessage ?? "");
      setMessageEdited(false);
      setOpen(false);
    },
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen && !messageEdited) {
      setMessageValue(defaultMessage ?? "");
    }
    if (!nextOpen) {
      setMessageEdited(false);
    }
    setOpen(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <LuxuryButton
          variant={triggerVariant}
          size={triggerSize}
          fit={triggerFit}
          className={triggerClassName}
        >
          {triggerLabel}
        </LuxuryButton>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 text-tlc-ink sm:max-w-[480px] sm:p-8 dark:bg-tlc-surface">
        <DialogHeader className="space-y-1.5 sm:space-y-2">
          <DialogTitle className="font-heading text-xl font-medium text-tlc-ink sm:text-2xl">
            Yêu cầu thẩm định 1-1
          </DialogTitle>
          <p className="text-xs leading-relaxed text-tlc-muted">
            Thông tin chỉ dùng để phản hồi đúng bài toán tài chính hoặc hồ sơ
            pháp lý của anh/chị.
          </p>
        </DialogHeader>

        {scenarioSummary && (
          <div className="mt-3 rounded-[4px] border border-tlc-bronze-border border-l-2 border-l-tlc-brand-gold bg-tlc-bronze-tint p-3 text-xs leading-relaxed text-tlc-ink">
            <p className="mb-0.5 font-sans text-xs font-semibold text-tlc-bronze">
              Kịch bản đính kèm
            </p>
            <p>{scenarioSummary}</p>
          </div>
        )}

        <form
          ref={formRef}
          action={handleSubmit}
          className="mt-3 space-y-3 sm:mt-4 sm:space-y-5"
          onFocusCapture={() =>
            trackAnalyticsEventOnce(
              `private:${sourcePath || projectId || "project"}`,
              "start_lead",
              { source_page: sourcePath || "/projects" },
            )
          }
        >
          {projectId && (
            <input type="hidden" name="projectId" value={projectId} />
          )}
          {sourcePath && (
            <input type="hidden" name="sourcePath" value={sourcePath} />
          )}

          <ContactChannelSelector
            contactChannel={contactChannel}
            onContactChannelChange={setContactChannel}
            callWindow={callWindow}
            onCallWindowChange={setCallWindow}
            variant="compact"
          />

          <div className="space-y-1.5">
            <label
              htmlFor="private-contact-name"
              className="block font-sans text-xs font-medium text-tlc-muted"
            >
              Danh xưng &amp; Họ tên *
            </label>
            <input
              name="fullName"
              id="private-contact-name"
              required
              className="h-10 w-full rounded-[4px] border border-tlc-border bg-tlc-canvas px-3 text-base text-tlc-ink focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm dark:border-tlc-border-strong"
              placeholder="Anh/Chị..."
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="private-contact-phone"
              className="block font-sans text-xs font-medium text-tlc-muted"
            >
              Số Zalo / Điện thoại *
            </label>
            <input
              name="phone"
              id="private-contact-phone"
              type="tel"
              required
              className="h-10 w-full rounded-[4px] border border-tlc-border bg-tlc-canvas px-3 text-base tabular-nums text-tlc-ink focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm dark:border-tlc-border-strong"
              placeholder="090..."
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="private-contact-message"
              className="block font-sans text-xs font-medium text-tlc-muted"
            >
              Nhu cầu cụ thể
            </label>
            <textarea
              name="message"
              id="private-contact-message"
              value={messageValue}
              onChange={(event) => {
                setMessageValue(event.target.value);
                setMessageEdited(true);
              }}
              className="min-h-[72px] w-full resize-none rounded-[4px] border border-tlc-border bg-tlc-canvas p-3 text-base text-tlc-ink focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:min-h-[90px] sm:text-sm dark:border-tlc-border-strong"
              placeholder="Dòng tiền, pháp lý, hay vị trí..."
            />
          </div>

          <LeadMockControls
            config={mockConfig}
            controlId="private-contact-lead-mock-outcome"
          />

          <TurnstileWidget
            action="contact"
            resetCounter={turnstileResetCounter}
            onTokenChange={setTurnstileToken}
          />

          <LuxuryButton
            type="submit"
            disabled={isSubmitDisabled}
            className="w-full"
          >
            {isPending ? "Đang gửi..." : "Gửi yêu cầu thẩm định 1-1"}
          </LuxuryButton>
          <p className="text-[11px] leading-relaxed text-tlc-muted">
            Khi gửi biểu mẫu, anh/chị xác nhận đã đọc{" "}
            <Link
              href="/privacy"
              className="font-semibold text-tlc-pine underline underline-offset-4"
            >
              chính sách bảo mật
            </Link>
            .
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
