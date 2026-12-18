import React from "react";

import { MockDataBadge } from "@/components/ui/mock-data-badge";

interface AdminPageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  usingMock?: boolean;
  actions?: React.ReactNode;
}

/** Shared top header layout for admin list and management pages. */
export function AdminPageHeader({
  title,
  description,
  badge,
  usingMock = false,
  actions,
}: AdminPageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
          {badge}
          {usingMock && (
            <MockDataBadge className="border-amber-300 bg-amber-50 text-amber-800" />
          )}
        </div>
        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>
      {actions}
    </div>
  );
}
