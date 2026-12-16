import Link from "next/link";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { InsightsExplorer } from "@/features/insights/components/InsightsExplorer";
import { getAllPosts } from "@/features/insights/content.server";
import { isPostIndexable } from "@/features/insights/editorial";
import { isPublicMockBadgeEnabled } from "@/lib/env.server";
import { isUiMockModeEnabled } from "@/lib/mocks/config";
import {
  isMockInsightViewState,
  mockInsightViewStateNames,
  mockInsightViewStates,
} from "@/lib/mocks/insights";
import { createCollectionPageSchema, serializeJsonLd } from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

const INSIGHTS_PAGE_TITLE = "Báo cáo và phân tích bất động sản Hà Nội";
const INSIGHTS_PAGE_DESCRIPTION =
  "Báo cáo thị trường bất động sản Hà Nội, phân tích quy hoạch, pháp lý, dòng tiền và các giả định có thể ảnh hưởng đến quyết định đầu tư.";

export async function generateMetadata() {
  const posts = await getAllPosts().catch(() => []);
  const hasIndexablePosts = posts.some((post) => isPostIndexable(post));
  return createPageMetadata({
    title: INSIGHTS_PAGE_TITLE,
    description: INSIGHTS_PAGE_DESCRIPTION,
    path: "/expert-insights",
    noIndex: !hasIndexablePosts,
  });
}

interface PageProps {
  searchParams: Promise<{
    mockState?: string | string[];
  }>;
}

export default async function ExpertInsightsPage({ searchParams }: PageProps) {
  const mockModeEnabled = isUiMockModeEnabled();

  if (!mockModeEnabled) {
    const posts = await getAllPosts();
    const indexablePosts = posts.filter((post) => isPostIndexable(post));
    const collectionSchema =
      indexablePosts.length > 0
        ? createCollectionPageSchema({
            name: INSIGHTS_PAGE_TITLE,
            description: INSIGHTS_PAGE_DESCRIPTION,
            path: "/expert-insights",
            items: indexablePosts.map((post) => ({
              name: post.title,
              path: `/expert-insights/${post.slug}`,
              description: post.excerpt || post.summary || undefined,
            })),
          })
        : null;

    return (
      <>
        {collectionSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: serializeJsonLd(collectionSchema),
            }}
          />
        )}
        <InsightsExplorer initialPosts={indexablePosts} />
      </>
    );
  }

  const requestedStateParam = (await searchParams).mockState;
  const requestedState = Array.isArray(requestedStateParam)
    ? requestedStateParam[0]
    : requestedStateParam;
  const mockState = isMockInsightViewState(requestedState)
    ? requestedState
    : "populated";
  const posts = mockInsightViewStates[mockState];

  return (
    <>
      <div className="fixed bottom-20 right-4 z-50 flex max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-[8px] border border-tlc-border bg-tlc-elevated/95 p-3 text-tlc-ink shadow-lg backdrop-blur-sm sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-[calc(100vw-3rem)]">
        {isPublicMockBadgeEnabled() && (
          <MockDataBadge className="border-amber-600/30 bg-tlc-warn-bg text-tlc-warn" />
        )}
        <nav
          aria-label="Chọn trạng thái mock của bài viết"
          className="flex flex-wrap gap-1"
        >
          {mockInsightViewStateNames.map((state) => (
            <Link
              key={state}
              href={{ pathname: "/expert-insights", query: { mockState: state } }}
              aria-current={state === mockState ? "page" : undefined}
              className={`rounded-[4px] px-2 py-1 text-[9px] font-semibold uppercase tracking-wider transition-colors ${
                state === mockState
                  ? "bg-tlc-pine text-tlc-pine-on"
                  : "bg-tlc-surface text-tlc-muted hover:text-tlc-ink"
              }`}
            >
              {state}
            </Link>
          ))}
        </nav>
      </div>
      <InsightsExplorer initialPosts={posts} />
    </>
  );
}
