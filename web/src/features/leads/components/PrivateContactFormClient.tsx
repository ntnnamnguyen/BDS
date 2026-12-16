"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { submitContact } from "@/features/leads/actions";
import { LeadMockControls } from "@/features/leads/components/LeadMockControls";
import {
  isTurnstileConfiguredClient,
  TurnstileWidget,
} from "@/features/leads/components/TurnstileWidget";
import { PREFERRED_CALL_WINDOWS } from "@/features/leads/schemas";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { LuxuryButton } from "@/components/ui/luxury-button";
import {
  trackAnalyticsEvent,
  trackAnalyticsEventOnce,
} from "@/lib/analytics/events";
import { useHasMounted } from "@/lib/use-has-mounted";
import { cn } from "@/lib/utils";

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
  triggerClassName,
}: PrivateContactFormClientProps) {
  const { resolvedTheme } = useTheme();
  const hasMounted = useHasMounted();
  const [open, setOpen] = useState(false);
  const [contactChannel, setContactChannel] = useState<
    "ZALO_PDF_ONLY" | "CALL_SCHEDULED"
  >("ZALO_PDF_ONLY");
  const [callWindow, setCallWindow] = useState<string>(PREFERRED_CALL_WINDOWS[1]);
  const [messageValue, setMessageValue] = useState(defaultMessage ?? "");
  const [messageEdited, setMessageEdited] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetCounter, setTurnstileResetCounter] = useState(0);
  const turnstileEnabled = isTurnstileConfiguredClient();
  const formRef = useRef<HTMLFormElement>(null);
  const requestIdRef = useRef<string | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen && !messageEdited) {
      setMessageValue(defaultMessage ?? "");
    }
    if (!nextOpen) {
      setMessageEdited(false);
    }
    setOpen(nextOpen);
  };

  const clientAction = (formData: FormData) => {
    requestIdRef.current ??= crypto.randomUUID();
    formData.set("clientRequestId", requestIdRef.current);

    const mergedInterestData: Record<string, LeadInterestPrimitive> = {
      ...(interestData ?? {}),
      preferredContactChannel: contactChannel,
      ...(contactChannel === "CALL_SCHEDULED"
        ? { preferredCallWindow: callWindow }
        : {}),
    };
    formData.set("interestData", JSON.stringify(mergedInterestData));

    if (turnstileToken) {
      formData.set("cf-turnstile-response", turnstileToken);
    }

    startTransition(async () => {
      try {
        const result = await submitContact(formData);

        if (result.success) {
          trackAnalyticsEvent("submit_lead", {
            source_page: sourcePath || "/projects",
          });
          toast.success(
            contactChannel === "ZALO_PDF_ONLY"
              ? "Đã ghi nhận! Tôi sẽ gửi bảng tính qua Zalo và không gọi điện làm phiền."
              : `Đã ghi nhận lịch hẹn trao đổi 15 phút (${callWindow}).`,
          );
          requestIdRef.current = null;
          formRef.current?.reset();
          setMessageValue(defaultMessage ?? "");
          setMessageEdited(false);
          setOpen(false);
          return;
        }

        toast.error(result.error);
      } catch {
        toast.error("Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau.");
      } finally {
        setTurnstileResetCounter((c) => c + 1);
      }
    });
  };

  const turnstileTheme =
    hasMounted && resolvedTheme === "dark" ? "dark" : "light";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <LuxuryButton variant={triggerVariant} className={triggerClassName}>
          {triggerLabel}
        </LuxuryButton>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[12px] border border-tlc-border bg-tlc-elevated p-5 text-tlc-ink sm:max-w-[480px] sm:p-8">
        <DialogHeader className="space-y-1.5 sm:space-y-2">
          <DialogTitle className="font-heading text-xl font-bold text-tlc-ink sm:text-2xl">
            Yêu cầu thẩm định 1-1
          </DialogTitle>
          <p className="text-xs leading-relaxed text-tlc-muted">
            Thông tin chỉ dùng để phản hồi đúng bài toán tài chính hoặc hồ sơ
            pháp lý của anh/chị.
          </p>
        </DialogHeader>

        {scenarioSummary && (
          <div className="mt-3 rounded-[8px] border border-tlc-pine-border border-l-4 border-l-tlc-pine bg-tlc-pine-tint p-3 text-xs leading-relaxed text-tlc-ink">
            <p className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
              Kịch bản đính kèm
            </p>
            <p>{scenarioSummary}</p>
          </div>
        )}

        <form
          ref={formRef}
          action={clientAction}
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

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setContactChannel("ZALO_PDF_ONLY")}
              aria-pressed={contactChannel === "ZALO_PDF_ONLY"}
              className={cn(
                "cursor-pointer rounded-[6px] border px-2.5 py-2 text-center text-[11px] font-semibold transition-colors",
                contactChannel === "ZALO_PDF_ONLY"
                  ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                  : "border-tlc-border bg-tlc-surface text-tlc-body",
              )}
            >
              Chỉ gửi Zalo (Không gọi)
            </button>
            <button
              type="button"
              onClick={() => setContactChannel("CALL_SCHEDULED")}
              aria-pressed={contactChannel === "CALL_SCHEDULED"}
              className={cn(
                "cursor-pointer rounded-[6px] border px-2.5 py-2 text-center text-[11px] font-semibold transition-colors",
                contactChannel === "CALL_SCHEDULED"
                  ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                  : "border-tlc-border bg-tlc-surface text-tlc-body",
              )}
            >
              Gọi trao đổi 15 phút
            </button>
          </div>

          {contactChannel === "CALL_SCHEDULED" && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-tlc-muted">
                Khung giờ:
              </span>
              {PREFERRED_CALL_WINDOWS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setCallWindow(slot)}
                  aria-pressed={callWindow === slot}
                  className={cn(
                    "cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    callWindow === slot
                      ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                      : "border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine",
                  )}
                >
                  {slot}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="private-contact-name"
              className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
            >
              Danh xưng &amp; Họ tên *
            </label>
            <input
              name="fullName"
              id="private-contact-name"
              required
              className="h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-base text-tlc-ink focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm"
              placeholder="Anh/Chị..."
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="private-contact-phone"
              className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
            >
              Số Zalo / Điện thoại *
            </label>
            <input
              name="phone"
              id="private-contact-phone"
              type="tel"
              required
              className="h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-base tabular-nums text-tlc-ink focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm"
              placeholder="090..."
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="private-contact-message"
              className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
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
              className="min-h-[72px] w-full resize-none rounded-[6px] border border-tlc-border bg-tlc-canvas p-3 text-base text-tlc-ink focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:min-h-[90px] sm:text-sm"
              placeholder="Dòng tiền, pháp lý, hay vị trí..."
            />
          </div>

          <LeadMockControls
            config={mockConfig}
            controlId="private-contact-lead-mock-outcome"
            theme={turnstileTheme}
          />

          <TurnstileWidget
            action="contact"
            theme={turnstileTheme}
            resetCounter={turnstileResetCounter}
            onTokenChange={setTurnstileToken}
          />

          <LuxuryButton
            type="submit"
            disabled={isPending || (turnstileEnabled && !turnstileToken)}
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
