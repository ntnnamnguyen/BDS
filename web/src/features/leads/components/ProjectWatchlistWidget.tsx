"use client";

import Link from "next/link";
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

  const formBody = subscribed ? (
    <div className="space-y-3 border border-emerald-700/25 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-950">
      <div className="flex items-center gap-2 font-semibold">
        <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
        <span>Đã kích hoạt theo dõi cho {towerName || projectName}</span>
      </div>
      <p>
        Anh/chị sẽ nhận thông báo khi dự án có cập nhật bảng giá, văn bản pháp
        lý hoặc tiến độ xây dựng mới. Không gọi điện sales làm phiền.
      </p>
      <button
        type="button"
        onClick={() => setSubscribed(false)}
        className="border-b border-emerald-800 pb-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-900 cursor-pointer"
      >
        Đăng ký thêm kênh khác
      </button>
    </div>
  ) : (
    <form
      ref={formRef}
      action={handleSubmit}
      className="space-y-4"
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
        <legend className="text-[10px] font-semibold uppercase tracking-[0.18em] text-luxury-stone">
          Chọn cập nhật muốn nhận
        </legend>
        <div className="space-y-1.5">
          {WATCHLIST_TOPICS.map((topic) => {
            const checked = selectedTopics.includes(topic);
            return (
              <label
                key={topic}
                className="flex cursor-pointer items-center gap-2.5 border border-luxury-taupe/35 bg-white px-3 py-2 text-xs text-luxury-ink hover:border-luxury-bronze"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleTopic(topic)}
                  className="accent-luxury-bronze"
                />
                <span>{WATCHLIST_TOPIC_LABELS[topic]}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-3">
        <div>
          <label
            htmlFor={`${controlUid}-email`}
            className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-luxury-stone"
          >
            Email nhận bản tin (hoặc nhập Zalo/SĐT bên dưới)
          </label>
          <input
            id={`${controlUid}-email`}
            name="email"
            type="email"
            placeholder="ten@example.com"
            className="mt-1 w-full border border-luxury-taupe/60 bg-white px-3 py-2 text-xs text-luxury-ink placeholder:text-luxury-stone/60 focus:border-luxury-bronze focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`${controlUid}-phone`}
            className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-luxury-stone"
          >
            Số Zalo / Điện thoại (tùy chọn nếu đã nhập Email)
          </label>
          <input
            id={`${controlUid}-phone`}
            name="phone"
            type="tel"
            placeholder="09xx xxx xxx"
            className="mt-1 w-full border border-luxury-taupe/60 bg-white px-3 py-2 text-xs text-luxury-ink placeholder:text-luxury-stone/60 focus:border-luxury-bronze focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`${controlUid}-name`}
            className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-luxury-stone"
          >
            Danh xưng (tùy chọn)
          </label>
          <input
            id={`${controlUid}-name`}
            name="fullName"
            type="text"
            placeholder="Anh / Chị..."
            className="mt-1 w-full border border-luxury-taupe/60 bg-white px-3 py-2 text-xs text-luxury-ink placeholder:text-luxury-stone/60 focus:border-luxury-bronze focus:outline-none"
          />
        </div>
      </div>

      <LeadMockControls
        config={mockConfig}
        controlId={`${controlUid}-mock`}
        theme="light"
      />

      {turnstileEnabled && (
        <TurnstileWidget
          action="watchlist"
          theme="light"
          resetCounter={turnstileResetCounter}
          onTokenChange={setTurnstileToken}
        />
      )}

      <button
        type="submit"
        disabled={isPending || (turnstileEnabled && !turnstileToken)}
        className="w-full bg-luxury-ink px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-luxury-bronze disabled:opacity-50 cursor-pointer"
      >
        {isPending ? "Đang lưu đăng ký..." : "Nhận thông báo cập nhật mới"}
      </button>

      <p className="flex items-start gap-2 text-[11px] leading-relaxed text-luxury-stone">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-luxury-bronze" aria-hidden="true" />
        <span>
          Cam kết không gọi điện sales khi anh/chị chỉ đăng ký theo dõi. Xem{" "}
          <Link href="/privacy" className="underline hover:text-luxury-ink">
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
            className="inline-flex w-full items-center justify-center gap-2 border border-luxury-taupe/60 bg-[#FAF9F6] px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-luxury-ink transition-colors hover:border-luxury-bronze hover:text-luxury-bronze cursor-pointer"
          >
            <Bell className="h-3.5 w-3.5 text-luxury-bronze" aria-hidden="true" />
            <span>
              {triggerLabel ||
                `Theo dõi bảng giá & tiến độ ${towerName || projectName}`}
            </span>
          </button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[460px] rounded-none border-none bg-luxury-base p-8">
          <DialogHeader className="space-y-2">
            <DialogTitle className="font-serif text-2xl text-luxury-ink">
              Theo dõi {towerName ? `${towerName} · ` : ""}
              {projectName}
            </DialogTitle>
            <p className="text-xs leading-relaxed text-luxury-stone">
              Nhận thông báo tự động khi có bảng giá đợt mới, văn bản pháp lý
              hoặc tiến độ bàn giao — không cần để lại lịch hẹn gọi điện.
            </p>
          </DialogHeader>
          <div className="mt-4">{formBody}</div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <section
      aria-labelledby={`${controlUid}-heading`}
      className="border border-luxury-taupe/40 bg-[#FAF9F6] p-7 space-y-4"
    >
      <div className="flex items-start gap-2.5">
        <Bell className="mt-1 h-4 w-4 shrink-0 text-luxury-bronze" aria-hidden="true" />
        <div>
          <h2
            id={`${controlUid}-heading`}
            className="font-serif text-xl text-luxury-ink"
          >
            Nhận thông báo khi dự án có cập nhật mới
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-luxury-stone">
            Dành cho anh/chị đang theo dõi 1–3 tháng trước khi quyết định. Chỉ
            gửi thông tin qua Email hoặc Zalo theo đúng mục đã chọn.
          </p>
        </div>
      </div>

      {formBody}
    </section>
  );
}
