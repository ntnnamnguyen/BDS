"use client";

import { Minus, Plus } from "lucide-react";

import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

function stepClampedValue(
  current: number,
  delta: number,
  min: number,
  max: number,
  step: number,
): number {
  const next = Math.min(max, Math.max(min, current + delta));
  const precisionFactor = step < 1 ? 10 : 1;
  return Math.round(next * precisionFactor) / precisionFactor;
}

export interface StepperSliderProps {
  ariaLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (nextValue: number) => void;
  compact?: boolean;
}

export function StepperSlider({
  ariaLabel,
  value,
  min,
  max,
  step,
  onChange,
  compact = false,
}: StepperSliderProps) {
  const buttonSizeClass = compact ? "size-8" : "size-9";

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-label={`Giảm ${ariaLabel}`}
        disabled={value <= min}
        onClick={() => onChange(stepClampedValue(value, -step, min, max, step))}
        className={cn(
          "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-tlc-border bg-tlc-surface text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine disabled:pointer-events-none disabled:opacity-40",
          buttonSizeClass,
        )}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <div className="min-w-0 flex-1 px-0.5">
        <Slider
          aria-label={ariaLabel}
          value={[value]}
          min={min}
          max={max}
          step={step}
          onValueChange={(values) => onChange(values[0] ?? value)}
        />
      </div>
      <button
        type="button"
        aria-label={`Tăng ${ariaLabel}`}
        disabled={value >= max}
        onClick={() => onChange(stepClampedValue(value, step, min, max, step))}
        className={cn(
          "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-tlc-border bg-tlc-surface text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine disabled:pointer-events-none disabled:opacity-40",
          buttonSizeClass,
        )}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
