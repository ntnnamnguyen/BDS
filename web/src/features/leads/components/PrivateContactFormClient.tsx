"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { submitContact } from "@/features/leads/actions";
import { LeadMockControls } from "@/features/leads/components/LeadMockControls";
import {
  isTurnstileConfiguredClient,
  TurnstileWidget,
} from "@/features/leads/components/TurnstileWidget";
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
  triggerLabel = "Kết nối riêng tư",
  triggerVariant = "primary",
  triggerClassName,
}: PrivateContactFormClientProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetCounter, setTurnstileResetCounter] = useState(0);
  const turnstileEnabled = isTurnstileConfiguredClient();
  const formRef = useRef<HTMLFormElement>(null);
  const requestIdRef = useRef<string | null>(null);

  const clientAction = (formData: FormData) => {
    requestIdRef.current ??= crypto.randomUUID();
    formData.set("clientRequestId", requestIdRef.current);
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
          toast.success("Yêu cầu tư vấn đã được gửi riêng tư.");
          requestIdRef.current = null;
          formRef.current?.reset();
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <LuxuryButton variant={triggerVariant} className={triggerClassName}>
          {triggerLabel}
        </LuxuryButton>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[460px] bg-luxury-base border-none rounded-none p-10">
        <DialogHeader className="space-y-4">
          <DialogTitle className="font-serif text-3xl text-luxury-ink">
            Yêu cầu tư vấn
          </DialogTitle>
          <p className="font-sans text-xs text-luxury-stone leading-relaxed uppercase tracking-widest">
            Thông tin chỉ được dùng để phản hồi yêu cầu tư vấn của anh/chị.
          </p>
        </DialogHeader>

        {scenarioSummary && (
          <div className="mt-4 border-l-2 border-luxury-bronze bg-luxury-taupe/10 p-3 text-xs leading-relaxed text-luxury-ink">
            <p className="font-semibold uppercase tracking-wider text-[10px] text-luxury-bronze mb-1">
              Kịch bản đính kèm
            </p>
            <p>{scenarioSummary}</p>
          </div>
        )}

        <form
          ref={formRef}
          action={clientAction}
          className="space-y-8 mt-6"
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
          {interestData && (
            <input
              type="hidden"
              name="interestData"
              value={JSON.stringify(interestData)}
            />
          )}

          <div className="space-y-2 group">
            <label htmlFor="private-contact-name" className="font-sans text-[10px] uppercase tracking-luxury text-luxury-stone group-focus-within:text-luxury-bronze transition-colors">
              Danh xưng & Họ tên
            </label>
            <input
              name="name"
              id="private-contact-name"
              required
              className="w-full bg-transparent border-b border-luxury-taupe py-2 focus:outline-none focus:border-luxury-bronze transition-all font-serif text-lg"
              placeholder="Anh/Chị..."
            />
          </div>

          <div className="space-y-2 group">
            <label htmlFor="private-contact-phone" className="font-sans text-[10px] uppercase tracking-luxury text-luxury-stone group-focus-within:text-luxury-bronze transition-colors">
              Phương thức liên hệ (Zalo/iMessage)
            </label>
            <input
              name="phone_number"
              id="private-contact-phone"
              type="tel"
              required
              className="w-full bg-transparent border-b border-luxury-taupe py-2 focus:outline-none focus:border-luxury-bronze transition-all font-serif text-lg"
              placeholder="090..."
            />
          </div>

          <div className="space-y-2 group">
            <label htmlFor="private-contact-message" className="font-sans text-[10px] uppercase tracking-luxury text-luxury-stone group-focus-within:text-luxury-bronze transition-colors">
              Nhu cầu cụ thể
            </label>
            <textarea
              name="message"
              id="private-contact-message"
              defaultValue={defaultMessage}
              className="w-full bg-transparent border-b border-luxury-taupe py-2 focus:outline-none focus:border-luxury-bronze transition-all font-serif text-lg min-h-[100px] resize-none"
              placeholder="Dòng tiền, pháp lý, hay vị trí..."
            />
          </div>

          <LeadMockControls
            config={mockConfig}
            controlId="private-contact-lead-mock-outcome"
          />

          <TurnstileWidget
            action="contact"
            theme="light"
            resetCounter={turnstileResetCounter}
            onTokenChange={setTurnstileToken}
          />

          <LuxuryButton
            type="submit"
            disabled={isPending || (turnstileEnabled && !turnstileToken)}
            className="w-full mt-4"
          >
            {isPending ? "Đang gửi..." : "Gửi yêu cầu tư vấn"}
          </LuxuryButton>
          <p className="text-[11px] leading-relaxed text-luxury-stone">
            Khi gửi biểu mẫu, anh/chị xác nhận đã đọc{' '}
            <Link href="/privacy" className="border-b border-luxury-bronze text-luxury-ink">
              chính sách bảo mật
            </Link>
            .
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
