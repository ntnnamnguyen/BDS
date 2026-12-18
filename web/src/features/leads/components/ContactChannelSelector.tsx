"use client";

import { MessageCircle, PhoneCall } from "lucide-react";

import { ScrollRail } from "@/components/ui/layout-primitives";
import { PREFERRED_CALL_WINDOWS } from "@/features/leads/schemas";
import { cn } from "@/lib/utils";

export type ContactChannelPreference = "ZALO_PDF_ONLY" | "CALL_SCHEDULED";

interface ContactChannelSelectorProps {
  contactChannel: ContactChannelPreference;
  onContactChannelChange: (channel: ContactChannelPreference) => void;
  callWindow: string;
  onCallWindowChange: (slot: string) => void;
  variant?: "detailed" | "compact";
}

/** Shared channel preference & scheduled call window selector for lead forms. */
export function ContactChannelSelector({
  contactChannel,
  onContactChannelChange,
  callWindow,
  onCallWindowChange,
  variant = "detailed",
}: ContactChannelSelectorProps) {
  if (variant === "compact") {
    return (
      <>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onContactChannelChange("ZALO_PDF_ONLY")}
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
            onClick={() => onContactChannelChange("CALL_SCHEDULED")}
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
          <div className="min-w-0 space-y-1.5">
            <span className="block text-[11px] font-medium text-tlc-muted">
              Khung giờ:
            </span>
            <ScrollRail
              wrapFrom="sm"
              fadeBgClassName="from-tlc-elevated"
              role="group"
              aria-label="Chọn khung giờ gọi"
              railClassName="gap-1.5"
            >
              {PREFERRED_CALL_WINDOWS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => onCallWindowChange(slot)}
                  aria-pressed={callWindow === slot}
                  className={cn(
                    "shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    callWindow === slot
                      ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                      : "border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine",
                  )}
                >
                  {slot}
                </button>
              ))}
            </ScrollRail>
          </div>
        )}
      </>
    );
  }

  return (
    <fieldset className="space-y-2.5">
      <legend className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
        Hình thức phản hồi mong muốn *
      </legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onContactChannelChange("ZALO_PDF_ONLY")}
          aria-pressed={contactChannel === "ZALO_PDF_ONLY"}
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-[8px] border p-3.5 text-left transition-colors",
            contactChannel === "ZALO_PDF_ONLY"
              ? "border-tlc-pine bg-tlc-pine-tint text-tlc-ink"
              : "border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine",
          )}
        >
          <MessageCircle
            className={cn(
              "mt-0.5 h-4 w-4 shrink-0",
              contactChannel === "ZALO_PDF_ONLY"
                ? "text-tlc-pine"
                : "text-tlc-muted",
            )}
            aria-hidden="true"
          />
          <span>
            <strong className="block text-xs font-semibold text-tlc-ink">
              Chỉ gửi bảng tính &amp; PDF qua Zalo
            </strong>
            <span className="mt-0.5 block text-[11px] text-tlc-muted">
              Cam kết không gọi điện thoại
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onContactChannelChange("CALL_SCHEDULED")}
          aria-pressed={contactChannel === "CALL_SCHEDULED"}
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-[8px] border p-3.5 text-left transition-colors",
            contactChannel === "CALL_SCHEDULED"
              ? "border-tlc-pine bg-tlc-pine-tint text-tlc-ink"
              : "border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine",
          )}
        >
          <PhoneCall
            className={cn(
              "mt-0.5 h-4 w-4 shrink-0",
              contactChannel === "CALL_SCHEDULED"
                ? "text-tlc-pine"
                : "text-tlc-muted",
            )}
            aria-hidden="true"
          />
          <span>
            <strong className="block text-xs font-semibold text-tlc-ink">
              Hẹn gọi 15 phút theo khung giờ
            </strong>
            <span className="mt-0.5 block text-[11px] text-tlc-muted">
              Đúng giờ anh/chị rảnh
            </span>
          </span>
        </button>
      </div>

      {contactChannel === "CALL_SCHEDULED" && (
        <div className="min-w-0 space-y-2 pt-1">
          <span className="block text-xs text-tlc-muted">Khung giờ:</span>
          <ScrollRail
            wrapFrom="sm"
            fadeBgClassName="from-tlc-elevated"
            role="group"
            aria-label="Chọn khung giờ gọi"
          >
            {PREFERRED_CALL_WINDOWS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => onCallWindowChange(slot)}
                aria-pressed={callWindow === slot}
                className={cn(
                  "shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  callWindow === slot
                    ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                    : "border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine",
                )}
              >
                {slot}
              </button>
            ))}
          </ScrollRail>
        </div>
      )}
    </fieldset>
  );
}
