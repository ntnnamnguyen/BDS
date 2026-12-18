import Link from "next/link";
import { Bell, CalendarClock, Search } from "lucide-react";

import {
  getLeadIntentLabel,
  getLeadStatusLabel,
  LEAD_FOLLOW_UP_FILTERS,
  LEAD_STATUSES,
  type LeadFollowUpFilter,
  type LeadIntent,
  type LeadStatus,
} from "@/features/leads/schemas";
import { buildQueryHref } from "@/lib/format";

const FOLLOW_UP_LABELS: Record<LeadFollowUpFilter, string> = {
  overdue: "Quá hạn hẹn",
  today: "Hẹn hôm nay",
  upcoming: "Sắp tới",
};

type LeadsFilterState = {
  status?: LeadStatus;
  intent?: LeadIntent;
  followUp?: LeadFollowUpFilter;
  projectId?: string;
  search?: string;
};

export function buildLeadsFilterHref(
  params: LeadsFilterState & { page?: number },
): string {
  return buildQueryHref("/admin/leads", params);
}

export function LeadsSearchForm({ filters }: { filters: LeadsFilterState }) {
  const hasFilters = Boolean(
    filters.status ||
      filters.intent ||
      filters.followUp ||
      filters.projectId ||
      filters.search,
  );

  return (
    <form action="/admin/leads" method="GET" className="flex flex-wrap items-center gap-2">
      {filters.status && <input type="hidden" name="status" value={filters.status} />}
      {filters.intent && <input type="hidden" name="intent" value={filters.intent} />}
      {filters.followUp && <input type="hidden" name="followUp" value={filters.followUp} />}
      {filters.projectId && <input type="hidden" name="projectId" value={filters.projectId} />}
      <div className="relative">
        <Search
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          name="search"
          aria-label="Tìm khách hàng theo tên, số điện thoại hoặc email"
          defaultValue={filters.search ?? ""}
          placeholder="Tìm tên, SĐT, email..."
          className="w-64 max-w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-[#1F3A32] focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20"
        />
      </div>
      <button
        type="submit"
        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
      >
        Lọc
      </button>
      {hasFilters && (
        <Link
          href="/admin/leads"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
        >
          Xóa bộ lọc
        </Link>
      )}
    </form>
  );
}

export function LeadsFilterTabs({
  filters,
  intents,
}: {
  filters: LeadsFilterState;
  intents: readonly LeadIntent[];
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={buildLeadsFilterHref({ ...filters, status: undefined })}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
            !filters.status
              ? "bg-[#1F3A32] text-white border-[#1F3A32] shadow-xs"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          Tất cả trạng thái
        </Link>
        {LEAD_STATUSES.map((status) => (
          <Link
            key={status}
            href={buildLeadsFilterHref({ ...filters, status })}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
              filters.status === status
                ? "bg-[#1F3A32] text-white border-[#1F3A32] shadow-xs"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {getLeadStatusLabel(status)}
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
          <Bell size={14} aria-hidden="true" />
          Phân loại:
        </span>
        <Link
          href={buildLeadsFilterHref({ ...filters, intent: undefined })}
          className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
            !filters.intent
              ? "bg-slate-800 text-white border-slate-800"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          Tất cả
        </Link>
        {intents.map((intent) => (
          <Link
            key={intent}
            href={buildLeadsFilterHref({ ...filters, intent })}
            className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
              filters.intent === intent
                ? intent === "WATCHLIST"
                  ? "bg-teal-700 text-white border-teal-700"
                  : "bg-[#162B25] text-white border-[#162B25]"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {getLeadIntentLabel(intent)}
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
          <CalendarClock size={14} aria-hidden="true" />
          Lịch hẹn:
        </span>
        <Link
          href={buildLeadsFilterHref({ ...filters, followUp: undefined })}
          className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
            !filters.followUp
              ? "bg-slate-800 text-white border-slate-800"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          Tất cả
        </Link>
        {LEAD_FOLLOW_UP_FILTERS.map((filter) => (
          <Link
            key={filter}
            href={buildLeadsFilterHref({ ...filters, followUp: filter })}
            className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
              filters.followUp === filter
                ? "bg-amber-600 text-white border-amber-600"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {FOLLOW_UP_LABELS[filter]}
          </Link>
        ))}
      </div>
    </div>
  );
}
