"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export interface AdminActionOutcome {
  success: boolean;
  error?: string;
}

interface RunAdminActionOptions<TResult extends AdminActionOutcome> {
  successMessage?: string | ((result: Extract<TResult, { success: true }>) => string);
  showErrorToast?: boolean;
  refresh?: boolean;
  redirectTo?: string;
  onSuccess?: (result: Extract<TResult, { success: true }>) => void;
  onError?: (result: Extract<TResult, { success: false }>) => void;
}

/** Coordinates pending transitions, toast feedback, and router refreshes for admin mutations. */
export function useAdminAction() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const runAction = <TResult extends AdminActionOutcome>(
    action: () => Promise<TResult>,
    options: RunAdminActionOptions<TResult> = {},
  ) => {
    if (isPending) return;
    const {
      successMessage,
      showErrorToast = true,
      refresh = true,
      redirectTo,
      onSuccess,
      onError,
    } = options;

    startTransition(async () => {
      const result = await action();
      if (result.success) {
        const successResult = result as Extract<TResult, { success: true }>;
        if (successMessage) {
          toast.success(
            typeof successMessage === "function"
              ? successMessage(successResult)
              : successMessage,
          );
        }
        onSuccess?.(successResult);
        if (redirectTo) {
          router.push(redirectTo);
        }
        if (refresh) {
          router.refresh();
        }
        return;
      }

      const errorResult = result as Extract<TResult, { success: false }>;
      if (showErrorToast && result.error) {
        toast.error(result.error);
      }
      onError?.(errorResult);
    });
  };

  return { isPending, runAction, router };
}
