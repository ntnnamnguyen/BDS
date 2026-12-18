"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { useId, useRef, useState, useTransition } from "react";
import { ArrowRight, BellRing, CheckCircle2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { subscribeProjectWatchlist } from "@/features/leads/actions";
import { LeadMockControls } from "@/features/leads/components/LeadMockControls";
import {
  isTurnstileConfiguredClient,
  TurnstileWidget,
} from "@/features/leads/components/TurnstileWidget";
import type { ProjectBudgetBucket } from "@/features/projects/schemas";
import {
  trackAnalyticsEvent,
  trackAnalyticsEventOnce,
} from "@/lib/analytics/events";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import { useHasMounted } from "@/lib/use-has-mounted";
import { cn } from "@/lib/utils";

export const BUDGET_ALERT_TIERS = [
  { label: "Dưới 5 tỷ", defaultBucket: "under_5" },
  { label: "5 – 10 tỷ", defaultBucket: "5_10" },
  { label: "10 – 15 tỷ", defaultBucket: "10_15" },
  { label: "Trên 15 tỷ", defaultBucket: "15_30" },
] as const;

export type BudgetAlertTierLabel = (typeof BUDGET_ALERT_TIERS)[number]["label"];

export function resolveBudgetAlertTierForPrice(
  priceVnd: number,
): BudgetAlertTierLabel {
  const priceBillion = Number.isFinite(priceVnd)
    ? Math.max(0, priceVnd) / 1_000_000_000
    : 0;
  if (priceBillion < 5) return "Dưới 5 tỷ";
  if (priceBillion < 10) return "5 – 10 tỷ";
  if (priceBillion < 15) return "10 – 15 tỷ";
  return "Trên 15 tỷ";
}

function resolveBucketForTier(
  tier: BudgetAlertTierLabel,
  suggestedBudgetBucket?: ProjectBudgetBucket,
): ProjectBudgetBucket {
  if (
    tier === "Trên 15 tỷ" &&
    suggestedBudgetBucket &&
    (suggestedBudgetBucket === "15_30" ||
      suggestedBudgetBucket === "30_50" ||
      suggestedBudgetBucket === "over_50")
  ) {
    return suggestedBudgetBucket;
  }
  const matched = BUDGET_ALERT_TIERS.find((item) => item.label === tier);
  return matched?.defaultBucket ?? "5_10";
}

export interface BudgetAlertCardProps {
  mockConfig: LeadMockUiConfig;
  sourcePath?: string;
  suggestedBudgetTier?: BudgetAlertTierLabel;
  suggestedBudgetBucket?: ProjectBudgetBucket;
  equityBillion?: number;
  title?: string;
  description?: string;
  className?: string;
}

export function BudgetAlertCard({
  mockConfig,
  sourcePath = "/analysis#budget-alert",
  suggestedBudgetTier,
  suggestedBudgetBucket,
  equityBillion,
  title = "Nhận quỹ căn đúng tầm tài chính qua Zalo",
  description = "Chưa cần quyết định vội. Để lại số Zalo để nhận bản lọc quỹ căn & báo cáo pháp lý khi có sản phẩm khớp ngân sách an toàn của anh/chị.",
  className,
}: BudgetAlertCardProps) {
  const controlUid = useId();
  const { resolvedTheme } = useTheme();
  const hasMounted = useHasMounted();
  const [manualTier, setManualTier] = useState<BudgetAlertTierLabel | null>(
    null,
  );
  const [showOptionalEmail, setShowOptionalEmail] = useState(false);
  const [subscribedTier, setSubscribedTier] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetCounter, setTurnstileResetCounter] = useState(0);
  const turnstileEnabled = isTurnstileConfiguredClient();
  const formRef = useRef<HTMLFormElement>(null);
  const requestIdRef = useRef<string | null>(null);

  const activeTier: BudgetAlertTierLabel =
    manualTier ?? suggestedBudgetTier ?? "5 – 10 tỷ";
  const targetBucket = resolveBucketForTier(activeTier, suggestedBudgetBucket);
  const projectsHref = `/projects?budget=${encodeURIComponent(targetBucket)}`;
  const turnstileTheme =
    hasMounted && resolvedTheme === "dark" ? "dark" : "light";

  const handleSubmit = (formData: FormData) => {
    const rawPhone = String(formData.get("phone") ?? "").trim();
    const rawEmail = String(formData.get("email") ?? "").trim();
    if (!rawPhone && !rawEmail) {
      toast.error("Vui lòng nhập Số Zalo (hoặc Email) để nhận quỹ căn phù hợp.");
      return;
    }

    requestIdRef.current ??= crypto.randomUUID();
    formData.set("clientRequestId", requestIdRef.current);
    formData.set("budgetTier", activeTier);
    formData.set("sourcePath", sourcePath);
    formData.delete("projectId");
    formData.delete("watchlistTopics");
    formData.append("watchlistTopics", "PRICE_UPDATE");
    if (equityBillion !== undefined && Number.isFinite(equityBillion)) {
      formData.set("equityBillion", String(Math.max(0, Number(equityBillion.toFixed(2)))));
    } else {
      formData.delete("equityBillion");
    }
    if (turnstileToken) {
      formData.set("cf-turnstile-response", turnstileToken);
    }

    startTransition(async () => {
      try {
        const result = await subscribeProjectWatchlist(formData);
        if (result.success) {
          trackAnalyticsEvent("submit_lead", {
            source_page: sourcePath,
          });
          toast.success(
            `Đã đăng ký nhận quỹ căn tầm tiền ${activeTier} qua Zalo.`,
          );
          requestIdRef.current = null;
          formRef.current?.reset();
          setSubscribedTier(activeTier);
          return;
        }
        toast.error(result.error);
      } catch {
        toast.error(
          "Không thể lưu đăng ký nhận báo cáo lúc này. Vui lòng thử lại sau.",
        );
      } finally {
        setTurnstileResetCounter((c) => c + 1);
      }
    });
  };

  return (
    <div
      className={cn(
        "rounded-[10px] border border-tlc-pine-border bg-tlc-elevated p-4 sm:p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-tlc-border pb-3.5">
        <div className="min-w-0 space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
            <BellRing className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Theo dõi quỹ căn không áp lực</span>
          </p>
          <h3 className="font-heading text-lg font-semibold text-tlc-ink">
            {title}
          </h3>
          <p className="text-xs leading-relaxed text-tlc-body">{description}</p>
        </div>
        <Link
          href={projectsHref}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-tlc-pine underline-offset-4 transition-colors hover:underline"
        >
          <span>Xem dự án trong tầm giá này</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {subscribedTier ? (
        <div className="mt-4 space-y-3 rounded-[8px] border border-tlc-pine-border bg-tlc-safe-bg p-4 text-xs leading-relaxed text-tlc-ink">
          <div className="flex items-center gap-2 font-semibold text-tlc-safe">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Đã đăng ký nhận quỹ căn tầm tiền {subscribedTier}</span>
          </div>
          <p className="text-tlc-body">
            Khi có báo cáo pháp lý hoặc quỹ căn mới khớp tầm tài chính{" "}
            <strong className="text-tlc-ink">{subscribedTier}</strong>, đội ngũ
            sẽ gửi trực tiếp qua Zalo. Cam kết không gọi điện làm phiền.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link
              href={projectsHref}
              className="inline-flex items-center gap-1 font-semibold text-tlc-pine underline underline-offset-4"
            >
              <span>Xem dự án trong tầm giá này →</span>
            </Link>
            <button
              type="button"
              onClick={() => setSubscribedTier(null)}
              className="cursor-pointer font-semibold text-tlc-muted underline underline-offset-4 hover:text-tlc-ink"
            >
              Đăng ký thêm tầm giá khác
            </button>
          </div>
        </div>
      ) : (
        <form
          ref={formRef}
          action={handleSubmit}
          className="mt-4 space-y-4"
          onFocusCapture={() =>
            trackAnalyticsEventOnce(
              `budget-alert:${sourcePath}`,
              "start_lead",
              { source_page: sourcePath },
            )
          }
        >
          <div className="space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
              Chọn tầm tài chính muốn theo dõi
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {BUDGET_ALERT_TIERS.map((tier) => {
                const isSelected = activeTier === tier.label;
                return (
                  <button
                    key={tier.label}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setManualTier(tier.label)}
                    className={cn(
                      "h-9 cursor-pointer rounded-[6px] border px-2.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                      isSelected
                        ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                        : "border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine hover:text-tlc-pine",
                    )}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${controlUid}-phone`}
                className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
              >
                Số Zalo nhận báo cáo
              </label>
              <input
                id={`${controlUid}-phone`}
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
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
                autoComplete="name"
                placeholder="Anh / Chị..."
                className="mt-1 h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-base text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm"
              />
            </div>
          </div>

          {showOptionalEmail ? (
            <div>
              <label
                htmlFor={`${controlUid}-email`}
                className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
              >
                Email nhận bản tin (tùy chọn thay thế Zalo)
              </label>
              <input
                id={`${controlUid}-email`}
                name="email"
                type="email"
                autoComplete="email"
                placeholder="ten@example.com"
                className="mt-1 h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-base text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowOptionalEmail(true)}
              className="cursor-pointer text-[11px] font-semibold text-tlc-pine underline-offset-4 hover:underline"
            >
              + Hoặc nhận qua Email thay vì Zalo
            </button>
          )}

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

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={isPending || (turnstileEnabled && !turnstileToken)}
              className="h-11 flex-1 cursor-pointer rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine disabled:opacity-50"
            >
              {isPending
                ? "Đang lưu đăng ký..."
                : "Nhận quỹ căn đúng tầm tiền qua Zalo"}
            </button>
            <Link
              href={projectsHref}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-surface px-4 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
            >
              <span>Xem dự án trong tầm giá này →</span>
            </Link>
          </div>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-tlc-muted">
            <ShieldCheck
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-tlc-pine"
              aria-hidden="true"
            />
            <span>
              Chỉ gửi báo cáo &amp; quỹ căn đúng ngân sách qua Zalo · Cam kết
              không gọi điện làm phiền.
            </span>
          </p>
        </form>
      )}
    </div>
  );
}
