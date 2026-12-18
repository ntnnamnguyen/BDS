import { cn } from "@/lib/utils";

export interface AnalysisKpiItem {
  label: string;
  value: string;
  suffix?: string;
  title?: string;
  valueClassName?: string;
}

export function AnalysisKpiGrid({ items }: { items: readonly AnalysisKpiItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="min-w-0 rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5"
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
            {item.label}
          </p>
          <p
            title={item.title}
            className={cn(
              "mt-1 break-words font-mono text-base font-bold tabular-nums text-tlc-ink sm:text-lg",
              item.valueClassName,
            )}
          >
            {item.value}
            {item.suffix && (
              <span className="text-xs font-normal text-tlc-muted">
                {item.suffix}
              </span>
            )}
          </p>
        </div>
      ))}
    </div>
  );
}
