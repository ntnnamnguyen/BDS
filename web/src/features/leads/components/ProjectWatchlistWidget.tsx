"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { useId, useRef, useState, useTransition } from "react";
import { Bell, CheckCircle2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { subscribeProjectWatchlist } from "@/features/leads/actions";
import { LeadMockControls } from "@/features/leads/components/LeadMockControls";
import {
  isTurnstileConfiguredClient,
  TurnstileWidget,
} from "@/features/leads/components/TurnstileWidget";
import {
  WATCHLIST_TOPIC_LABELS,
  WATCHLIST_TOPICS,
  type WatchlistTopic,
} from "@/features/leads/schemas";
import {
  trackAnalyticsEvent,
  trackAnalyticsEventOnce,
} from "@/lib/analytics/events";
import { useHasMounted } from "@/lib/use-has-mounted";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";

interface ProjectWatchlistWidgetProps {
  projectId: string;
  projectName: string;
  sourcePath: string;
  mockConfig: LeadMockUiConfig;
  towerName?: string;
  variant?: "card" | "dialog";
  triggerLabel?: string;
}

export function ProjectWatchlistWidget({
  projectId,
  projectName,
  sourcePath,
  mockConfig,
  towerName,
  variant = "card",
  triggerLabel,
}: ProjectWatchlistWidgetProps) {
  const controlUid = useId();
  const { resolvedTheme } = useTheme();
  const hasMounted = useHasMounted();
  const [open, setOpen] = useState(false);
  const [selectedTopics, setSelectedTopics] = useState<WatchlistTopic[]>([
    "PRICE_UPDATE",
    "LEGAL_MILESTONE",
  ]);
  const [subscribed, setSubscribed] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetCounter, setTurnstileResetCounter] = useState(0);
  const turnstileEnabled = isTurnstileConfiguredClient();
  const formRef = useRef<HTMLFormElement>(null);
  const requestIdRef = useRef<string | null>(null);

  const toggleTopic = (topic: WatchlistTopic) => {
    setSelectedTopics((prev) =>
      prev.includes(topic)
        ? prev.filter((item) => item !== topic)
        : [...prev, topic],
    );
  };

  const handleSubmit = (formData: FormData) => {
    if (selectedTopics.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 chủ đề cập nhật muốn theo dõi.");
      return;
    }

    requestIdRef.current ??= crypto.randomUUID();
    formData.set("clientRequestId", requestIdRef.current);
    formData.delete("watchlistTopics");
    for (const topic of selectedTopics) {
      formData.append("watchlistTopics", topic);
    }
    if (turnstileToken) {
      formData.set("cf-turnstile-response", turnstileToken);
    }

    startTransition(async () => {
      try {
        const result = await subscribeProjectWatchlist(formData);
        if (result.success) {
          trackAnalyticsEvent("submit_lead", {
            source_page: `${sourcePath}#watchlist`,
          });
          toast.success(
            "Đã đăng ký theo dõi. Hệ thống sẽ gửi thông báo khi có cập nhật mới.",
          );
          requestIdRef.current = null;
          formRef.current?.reset();
          setSubscribed(true);
          if (variant === "dialog") {
            setOpen(false);
          }
          return;
        }
        toast.error(result.error);
      } catch {
        toast.error("Không thể đăng ký theo dõi lúc này. Vui lòng thử lại sau.");
      } finally {
        setTurnstileResetCounter((c) => c + 1);
      }
    });
  };

  const turnstileTheme =
    hasMounted && resolvedTheme === "dark" ? "dark" : "light";

  const formBody = subscribed ? (
    <div className="space-y-3 rounded-[8px] border border-tlc-pine-border bg-tlc-safe-bg p-4 text-xs leading-relaxed text-tlc-ink">
      <div className="flex items-center gap-2 font-semibold text-tlc-safe">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        <span>Đã kích hoạt theo dõi cho {towerName || projectName}</span>
      </div>
      <p className="text-tlc-body">
        Anh/chị sẽ nhận thông báo khi dự án có cập nhật bảng giá, văn bản pháp
        lý hoặc tiến độ xây dựng mới. Không gọi điện sales làm phiền.
      </p>
      <button
        type="button"
        onClick={() => setSubscribed(false)}
        className="cursor-pointer font-semibold text-tlc-pine underline underline-offset-4"
      >
        Đăng ký thêm kênh khác
      </button>
    </div>
  ) : (
    <form
      ref={formRef}
      action={handleSubmit}
      className="space-y-2.5 sm:space-y-4"
      onFocusCapture={() =>
        trackAnalyticsEventOnce(
          `watchlist:${projectId}:${towerName ?? "project"}`,
          "start_lead",
          { source_page: `${sourcePath}#watchlist` },
        )
      }
    >
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="sourcePath" value={sourcePath} />
      {towerName && <input type="hidden" name="towerName" value={towerName} />}

      <fieldset className="space-y-2">
        <legend className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
          Chọn cập nhật muốn nhận
        </legend>
        <div className="space-y-1.5">
          {WATCHLIST_TOPICS.map((topic) => {
            const checked = selectedTopics.includes(topic);
            return (
              <label
                key={topic}
                className="flex cursor-pointer items-center gap-2.5 rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 py-2 text-xs text-tlc-ink transition-colors hover:border-tlc-pine"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleTopic(topic)}
                  className="accent-tlc-pine"
                />
                <span>{WATCHLIST_TOPIC_LABELS[topic]}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-2.5 sm:gap-3">
        <div>
          <label
            htmlFor={`${controlUid}-email`}
            className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
          >
            Email nhận bản tin (hoặc nhập Zalo bên dưới)
          </label>
          <input
            id={`${controlUid}-email`}
            name="email"
            type="email"
            placeholder="ten@example.com"
            className="mt-1 h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-base text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${controlUid}-phone`}
            className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
          >
            Số Zalo / Điện thoại (tùy chọn nếu đã nhập Email)
          </label>
          <input
            id={`${controlUid}-phone`}
            name="phone"
            type="tel"
            placeholder="09xx xxx xxx"
            className="mt-1 h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-base tabular-nums text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${controlUid}-name`}
            className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
          >
            Danh xưng (tùy chọn)
          </label>
          <input
            id={`${controlUid}-name`}
            name="fullName"
            type="text"
            placeholder="Anh / Chị..."
            className="mt-1 h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-base text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm"
          />
        </div>
      </div>

      <LeadMockControls
        config={mockConfig}
        controlId={`${controlUid}-mock`}
        theme={turnstileTheme}
      />

      {turnstileEnabled && (
        <TurnstileWidget
          action="watchlist"
          theme={turnstileTheme}
          resetCounter={turnstileResetCounter}
          onTokenChange={setTurnstileToken}
        />
      )}

      <button
        type="submit"
        disabled={isPending || (turnstileEnabled && !turnstileToken)}
        className="h-11 w-full cursor-pointer rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover disabled:opacity-50"
      >
        {isPending ? "Đang lưu đăng ký..." : "Đăng ký theo dõi dự án"}
      </button>

      <p className="flex items-start gap-2 text-[11px] leading-relaxed text-tlc-muted">
        <ShieldCheck
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-tlc-pine"
          aria-hidden="true"
        />
        <span>
          Cam kết không gọi điện sales khi anh/chị chỉ đăng ký theo dõi. Xem{" "}
          <Link
            href="/privacy"
            className="font-semibold text-tlc-pine underline underline-offset-4"
          >
            Chính sách bảo mật
          </Link>
          .
        </span>
      </p>
    </form>
  );

  if (variant === "dialog") {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[6px] border border-tlc-border bg-tlc-surface px-4 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
          >
            <Bell className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
            <span>
              {triggerLabel ||
                `Theo dõi bảng giá & tiến độ ${towerName || projectName}`}
            </span>
          </button>
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[12px] border border-tlc-border bg-tlc-elevated p-5 text-tlc-ink sm:max-w-[460px] sm:p-7">
          <DialogHeader className="space-y-2">
            <DialogTitle className="font-heading text-xl font-bold text-tlc-ink">
              Theo dõi {towerName ? `${towerName} · ` : ""}
              {projectName}
            </DialogTitle>
            <p className="text-xs leading-relaxed text-tlc-body">
              Nhận thông báo tự động khi có bảng giá đợt mới, văn bản pháp lý
              hoặc tiến độ bàn giao — không cần để lại lịch hẹn gọi điện.
            </p>
          </DialogHeader>
          <div className="mt-3">{formBody}</div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <section
      aria-labelledby={`${controlUid}-heading`}
      className="space-y-4 rounded-[10px] border border-tlc-border bg-tlc-surface p-6"
    >
      <div className="flex items-start gap-2.5">
        <Bell className="mt-0.5 h-4 w-4 shrink-0 text-tlc-pine" aria-hidden="true" />
        <div>
          <h2
            id={`${controlUid}-heading`}
            className="font-heading text-lg font-semibold text-tlc-ink"
          >
            Theo dõi biến động dự án
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-tlc-body">
            Nhận thông báo qua Email hoặc Zalo khi có bảng giá VAT mới, cập
            nhật 6 mốc pháp lý hoặc ảnh tiến độ thực địa.
          </p>
        </div>
      </div>

      {formBody}
    </section>
  );
}
