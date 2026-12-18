"use client";

import { useState } from "react";
import { toast } from "sonner";

interface PdfDownloadMessages {
  successMessage: string;
  errorMessage: string;
  logContext: string;
}

/**
 * Manages loading state, duplicate-click guarding, and toast feedback for imperative PDF downloads.
 */
export function usePdfDownload() {
  const [isGenerating, setIsGenerating] = useState(false);

  const runDownload = async (
    task: () => Promise<void>,
    messages: PdfDownloadMessages,
  ): Promise<void> => {
    if (isGenerating) return;
    setIsGenerating(true);

    try {
      await task();
      toast.success(messages.successMessage);
    } catch (error) {
      console.error(`[PDF] ${messages.logContext}:`, error);
      toast.error(messages.errorMessage);
    } finally {
      setIsGenerating(false);
    }
  };

  return { isGenerating, runDownload };
}
