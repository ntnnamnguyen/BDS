import { Quote } from "lucide-react";

export const ExpertInsight = ({ children, name = "Thế Nam Advisory Expert" }: { children: React.ReactNode, name?: string }) => (
  <div className="my-10 relative rounded-[10px] border border-tlc-border border-t-4 border-t-tlc-pine bg-tlc-surface p-6 sm:p-8">
    <Quote className="absolute -top-4 left-6 h-8 w-8 rounded-full border border-tlc-border bg-tlc-elevated p-1.5 text-tlc-pine" />
    <div className="text-base leading-relaxed text-tlc-ink">
      {children}
    </div>
    <div className="mt-5 flex items-center gap-3">
      <div className="h-[1px] w-8 bg-tlc-pine" />
      <span className="text-[11px] uppercase tracking-[0.06em] font-bold text-tlc-muted">{name}</span>
    </div>
  </div>
);
