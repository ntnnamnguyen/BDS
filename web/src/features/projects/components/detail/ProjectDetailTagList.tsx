"use client";

import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";

import { ScrollRail } from "@/components/ui/layout-primitives";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TAG_DISPLAY_LIMITS } from "@/features/projects/display-limits";

export interface ProjectDetailTagItem {
  label: string;
  href: string;
}

interface ProjectDetailTagListProps {
  items: readonly ProjectDetailTagItem[];
}

export function ProjectDetailTagList({ items }: ProjectDetailTagListProps) {
  const visibleItems = items.slice(0, TAG_DISPLAY_LIMITS.detailHeader);
  if (visibleItems.length === 0) return null;

  return (
    <TooltipProvider delayDuration={150}>
      <ScrollRail
        aria-label="Tag phong cách sống và phân loại"
        wrapFrom="sm"
        className="mt-2.5"
        railClassName="gap-1.5"
      >
        {visibleItems.map((item) => (
          <Tooltip key={item.label}>
            <TooltipTrigger asChild>
              <Link
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Tìm sản phẩm tương tự: ${item.label} (mở tab mới)`}
                className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-2.5 text-xs font-medium leading-none text-tlc-bronze transition-colors hover:border-tlc-bronze hover:bg-tlc-bronze-active-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-bronze focus-visible:ring-offset-1 focus-visible:ring-offset-tlc-canvas"
              >
                <span>{item.label}</span>
              </Link>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6} className="rounded-[4px]">
              <Search className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
              <span>Tìm sản phẩm tương tự: {item.label}</span>
              <ArrowUpRight className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
            </TooltipContent>
          </Tooltip>
        ))}
      </ScrollRail>
    </TooltipProvider>
  );
}
