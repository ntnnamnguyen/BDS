"use client";

import { ArrowRight, Home, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ActionBar, MetaList } from "@/components/ui/layout-primitives";

export interface FinancialLabLivingPlaceholderProps {
  projectName?: string;
  unitLabel?: string;
  onSwitchMode: (mode: "payment" | "stress") => void;
}

const UPCOMING_GROUPS = [
  {
    id: "handover",
    title: "Chi phí 1 lần khi nhận nhà",
    items: "2% kinh phí bảo trì (KPBT), lệ phí cấp sổ, hoàn thiện nội thất.",
    Icon: Home,
  },
  {
    id: "monthly",
    title: "Chi phí vận hành hàng tháng",
    items: "Phí quản lý, gửi xe, điện nước và chi phí sinh hoạt định kỳ.",
    Icon: Wallet,
  },
] as const;

/** Editorial placeholder shown for Tab 3 ("Chi phí khi ở") while the model is being prepared. */
export function FinancialLabLivingPlaceholder({
  projectName,
  unitLabel,
  onSwitchMode,
}: FinancialLabLivingPlaceholderProps) {
  const trimmedProject = projectName?.trim();
  const trimmedUnit = unitLabel?.trim();
  const contextItems = [trimmedProject, trimmedUnit].filter(Boolean);

  return (
    <section
      aria-label="Dự tính chi phí khi nhận nhà và vận hành"
      className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 md:p-8 dark:bg-tlc-canvas"
    >
      <div className="flex flex-col gap-3 border-b border-tlc-border pb-5">
        <span className="inline-flex w-fit items-center rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-2.5 py-1 text-xs font-medium text-tlc-bronze">
          Đang hoàn thiện
        </span>
        <div className="min-w-0 space-y-1.5">
          <h3 className="font-heading text-xl font-medium tracking-tight text-tlc-ink md:text-2xl">
            Dự tính chi phí khi nhận nhà &amp; vận hành
          </h3>
          {contextItems.length > 0 ? (
            <MetaList
              items={contextItems}
              showDotFrom="sm"
              className="text-xs text-tlc-muted md:text-sm"
            />
          ) : null}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {UPCOMING_GROUPS.map(({ id, title, items, Icon }) => (
          <div
            key={id}
            className="rounded-[4px] border border-tlc-border bg-tlc-surface p-4 md:p-5"
          >
            <div className="flex items-center gap-2">
              <Icon
                className="h-4 w-4 shrink-0 text-tlc-pine"
                aria-hidden="true"
              />
              <h4 className="text-sm font-medium text-tlc-ink">{title}</h4>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-tlc-body">{items}</p>
          </div>
        ))}
      </div>

      <ActionBar mobileLayout="stack" className="mt-6 pt-1">
        <Button
          type="button"
          size="lg"
          fit="truncate"
          onClick={() => onSwitchMode("payment")}
          className="bg-tlc-pine text-tlc-pine-on hover:bg-tlc-pine-hover focus-visible:ring-tlc-pine"
        >
          <span>Xem dòng tiền thanh toán</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          fit="truncate"
          onClick={() => onSwitchMode("stress")}
          className="border-tlc-border-strong bg-transparent text-tlc-ink hover:bg-tlc-surface focus-visible:ring-tlc-pine"
        >
          <span>Chạy Stress-test lãi suất</span>
        </Button>
      </ActionBar>
    </section>
  );
}
