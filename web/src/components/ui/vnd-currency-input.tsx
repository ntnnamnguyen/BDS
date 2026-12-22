"use client";

import {
  useLayoutEffect,
  useRef,
  type ChangeEvent,
  type ReactElement,
} from "react";

import { cn } from "@/lib/utils";

export interface VndCurrencyInputProps {
  id?: string;
  value: number | null;
  onChange: (next: number | null) => void;
  allowEmpty?: boolean;
  min?: number;
  max?: number;
  placeholder?: string;
  suffix?: string;
  compactHint?: string | null;
  ariaLabel?: string;
  className?: string;
  inputClassName?: string;
}

const vnIntegerFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 0,
});

function formatDigitsToVnd(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "";
  return vnIntegerFormatter.format(Math.round(Math.max(0, value)));
}

function clampToBounds(
  value: number,
  min?: number,
  max?: number,
): number {
  let next = value;
  if (typeof min === "number" && Number.isFinite(min)) {
    next = Math.max(min, next);
  }
  if (typeof max === "number" && Number.isFinite(max)) {
    next = Math.min(max, next);
  }
  return next;
}

function findCaretPositionForDigitCount(
  formatted: string,
  digitsBeforeCaret: number,
): number {
  if (digitsBeforeCaret <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i += 1) {
    if (/\d/.test(formatted[i] ?? "")) {
      seen += 1;
      if (seen >= digitsBeforeCaret) {
        return i + 1;
      }
    }
  }
  return formatted.length;
}

export function VndCurrencyInput({
  id,
  value,
  onChange,
  allowEmpty = false,
  min,
  max,
  placeholder,
  suffix = "đ",
  compactHint,
  ariaLabel,
  className,
  inputClassName,
}: VndCurrencyInputProps): ReactElement {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pendingDigitsBeforeCaretRef = useRef<number | null>(null);
  const displayValue = formatDigitsToVnd(value);

  useLayoutEffect(() => {
    const digitsBeforeCaret = pendingDigitsBeforeCaretRef.current;
    if (digitsBeforeCaret === null) return;
    pendingDigitsBeforeCaretRef.current = null;

    const el = inputRef.current;
    if (!el || document.activeElement !== el) return;

    const nextCaret = findCaretPositionForDigitCount(
      el.value,
      digitsBeforeCaret,
    );
    el.setSelectionRange(nextCaret, nextCaret);
  }, [displayValue]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    const selectionStart = event.target.selectionStart ?? raw.length;
    const digitsBeforeCaret = raw.slice(0, selectionStart).replace(/\D/g, "").length;
    const digitsOnly = raw.replace(/\D/g, "");

    if (digitsOnly === "") {
      pendingDigitsBeforeCaretRef.current = 0;
      if (allowEmpty) {
        onChange(null);
      } else {
        onChange(clampToBounds(0, undefined, max));
      }
      return;
    }

    const normalizedDigits = digitsOnly.replace(/^0+(?=\d)/, "");
    const parsed = Number(normalizedDigits);
    if (!Number.isFinite(parsed)) return;

    const bounded =
      typeof max === "number" && Number.isFinite(max)
        ? Math.min(max, parsed)
        : parsed;
    pendingDigitsBeforeCaretRef.current = digitsBeforeCaret;
    onChange(bounded);
  };

  const handleBlur = () => {
    if (value === null) return;
    if (!Number.isFinite(value)) {
      onChange(allowEmpty ? null : clampToBounds(0, min, max));
      return;
    }
    const clamped = clampToBounds(Math.round(value), min, max);
    if (clamped !== value) {
      onChange(clamped);
    }
  };

  const hasSuffix = suffix.length > 0;
  const trimmedHint = compactHint?.trim() ?? "";

  return (
    <div className={cn("min-w-0", className)}>
      <div className="relative min-w-0">
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={displayValue}
          placeholder={placeholder}
          aria-label={ariaLabel}
          onChange={handleChange}
          onBlur={handleBlur}
          className={cn(
            "h-10 w-full rounded-[4px] border border-tlc-border bg-tlc-elevated px-3 py-2 text-sm text-tlc-ink tabular-nums placeholder:text-tlc-muted transition-colors focus:border-tlc-pine focus:outline-none focus:ring-2 focus:ring-tlc-pine/20",
            hasSuffix && (suffix.length > 2 ? "pr-12" : "pr-8"),
            inputClassName,
          )}
        />
        {hasSuffix ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-tlc-muted"
          >
            {suffix}
          </span>
        ) : null}
      </div>
      {trimmedHint ? (
        <p className="mt-1 text-xs text-tlc-muted metric-value">
          {trimmedHint}
        </p>
      ) : null}
    </div>
  );
}
