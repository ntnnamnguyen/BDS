"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { isTurnstileConfiguredClient } from "@/features/leads/components/TurnstileWidget";
import { trackAnalyticsEvent } from "@/lib/analytics/events";
import type { ActionResult } from "@/lib/api/schemas";

interface UseLeadFormSubmissionOptions {
  sourcePage: string;
  action: (formData: FormData) => Promise<ActionResult>;
  getSuccessMessage: string | (() => string);
  fallbackErrorMessage?: string;
  networkErrorMessage?: string;
  /** Return `false` to abort submission before mutating request state. */
  prepareFormData?: (formData: FormData) => boolean | void;
  onSuccess?: () => void;
}

/**
 * Shared client submission lifecycle for lead & watchlist forms:
 * idempotency key, Turnstile token attachment/reset, analytics, and toasts.
 */
export function useLeadFormSubmission({
  sourcePage,
  action,
  getSuccessMessage,
  fallbackErrorMessage = "Có lỗi xảy ra, vui lòng thử lại.",
  networkErrorMessage = "Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau.",
  prepareFormData,
  onSuccess,
}: UseLeadFormSubmissionOptions) {
  const [isPending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetCounter, setTurnstileResetCounter] = useState(0);
  const turnstileEnabled = isTurnstileConfiguredClient();
  const formRef = useRef<HTMLFormElement>(null);
  const requestIdRef = useRef<string | null>(null);

  const handleSubmit = (formData: FormData) => {
    if (prepareFormData && prepareFormData(formData) === false) {
      return;
    }

    requestIdRef.current ??= crypto.randomUUID();
    formData.set("clientRequestId", requestIdRef.current);

    if (turnstileToken) {
      formData.set("cf-turnstile-response", turnstileToken);
    }

    startTransition(async () => {
      try {
        const result = await action(formData);
        if (result.success) {
          trackAnalyticsEvent("submit_lead", { source_page: sourcePage });
          toast.success(
            typeof getSuccessMessage === "function"
              ? getSuccessMessage()
              : getSuccessMessage,
          );
          requestIdRef.current = null;
          formRef.current?.reset();
          onSuccess?.();
          return;
        }
        toast.error(result.error || fallbackErrorMessage);
      } catch {
        toast.error(networkErrorMessage);
      } finally {
        setTurnstileResetCounter((c) => c + 1);
      }
    });
  };

  return {
    formRef,
    isPending,
    turnstileEnabled,
    turnstileToken,
    setTurnstileToken,
    turnstileResetCounter,
    isSubmitDisabled: isPending || (turnstileEnabled && !turnstileToken),
    handleSubmit,
  };
}
