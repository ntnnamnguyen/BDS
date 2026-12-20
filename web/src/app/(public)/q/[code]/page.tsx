import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, Clock, MessageSquareText } from "lucide-react";

import { ActionBar } from "@/components/ui/layout-primitives";
import { PublicQuoteView } from "@/features/quotes/components/PublicQuoteView";
import {
  getPublicQuoteSnapshotByShortCode,
  type PublicQuoteLookupResult,
} from "@/server/quotes/quotes.service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NOINDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
  noarchive: true,
  nocache: true,
};

const loadPublicQuote = cache(
  async (code: string): Promise<PublicQuoteLookupResult> => {
    try {
      return await getPublicQuoteSnapshotByShortCode(code);
    } catch {
      return { state: "NOT_FOUND" };
    }
  },
);

interface PublicQuotePageProps {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({
  params,
}: PublicQuotePageProps): Promise<Metadata> {
  const { code } = await params;
  const result = await loadPublicQuote(code);

  if (result.state !== "ACTIVE") {
    return {
      title: "Phiếu tính giá không khả dụng",
      description: "Liên kết phiếu tính giá này hiện không còn hiệu lực.",
      robots: NOINDEX_ROBOTS,
      openGraph: {
        title: "Phiếu tính giá không khả dụng",
        description: "Liên kết phiếu tính giá này hiện không còn hiệu lực.",
      },
      twitter: {
        title: "Phiếu tính giá không khả dụng",
        description: "Liên kết phiếu tính giá này hiện không còn hiệu lực.",
      },
    };
  }

  const { projectName, unitCode, policyVersionCode, computedSnapshot } =
    result.quote;
  const title = `Phiếu tính giá tạm tính · ${projectName} · Mã căn ${unitCode}`;
  const description = `Chính sách ${policyVersionCode} · Phương án ${computedSnapshot.schemeName}.`;

  return {
    title,
    description,
    robots: NOINDEX_ROBOTS,
    openGraph: {
      title,
      description,
    },
    twitter: {
      title,
      description,
    },
  };
}

function UnavailableQuoteView({
  state,
}: {
  state: "REVOKED" | "EXPIRED";
}) {
  const heading =
    state === "REVOKED"
      ? "Phiếu tính giá đã thu hồi"
      : "Phiếu tính giá đã hết hiệu lực";

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-2xl items-center px-4 py-16 sm:px-6">
      <section className="w-full rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 sm:p-10">
        <div className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze">
          <Clock className="h-5 w-5" aria-hidden="true" />
        </div>

        <h1 className="mt-5 font-heading text-2xl font-medium tracking-tight text-tlc-ink sm:text-3xl">
          {heading}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-tlc-body sm:text-base">
          Phiếu tính giá đã được thu hồi hoặc hết hiệu lực — vui lòng liên hệ tư
          vấn viên để nhận bảng tính mới nhất.
        </p>

        <ActionBar mobileLayout="stack" className="mt-7">
          <Link
            href="/contact"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[4px] bg-tlc-pine px-5 text-sm font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
          >
            <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Liên hệ tư vấn viên</span>
          </Link>
          <Link
            href="/projects"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[4px] border border-tlc-border bg-tlc-surface px-5 text-sm font-medium text-tlc-ink transition-colors hover:border-tlc-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Xem danh sách dự án</span>
          </Link>
        </ActionBar>
      </section>
    </main>
  );
}

export default async function PublicQuotePage({ params }: PublicQuotePageProps) {
  const { code } = await params;
  const result = await loadPublicQuote(code);

  if (result.state === "NOT_FOUND") {
    notFound();
  }

  if (result.state === "REVOKED" || result.state === "EXPIRED") {
    return <UnavailableQuoteView state={result.state} />;
  }

  return (
    <PublicQuoteView
      quote={result.quote}
      latestActivePolicy={result.latestActivePolicy}
      hasNewerActivePolicy={result.hasNewerActivePolicy}
    />
  );
}
