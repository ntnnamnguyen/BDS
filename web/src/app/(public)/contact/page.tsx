import {
  ContactPageClient,
  type ContactPageTab,
} from "@/features/leads/components/ContactPageClient";
import { getProjects } from "@/features/projects/api.server";
import { CATALOG_DISPLAY_LIMITS } from "@/features/projects/display-limits";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
} from "@/lib/env.server";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import { createPageMetadata } from "@/lib/seo/metadata";
import { getPublicSiteContact } from "@/server/site/contact-settings.service";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Trao đổi 1-1 & Nhận bảng tính dòng tiền",
  description:
    "Gửi nhu cầu dự án, vốn tự có hoặc chọn chế độ chỉ gửi PDF qua Zalo không gọi điện làm phiền trên Hồ Sơ Chung Cư.",
  path: "/contact",
});

interface ContactPageProps {
  searchParams?: Promise<{
    tab?: string;
    topic?: string;
    project?: string;
  }>;
}

function resolveInitialContactTab(
  tab?: string,
  topic?: string,
): ContactPageTab {
  const normalizedTab = tab?.trim().toLowerCase();
  if (normalizedTab === "work" || normalizedTab === "feedback") {
    return "work";
  }
  if (normalizedTab === "watchlist") {
    return "watchlist";
  }
  const normalizedTopic = topic?.trim().toLowerCase();
  if (normalizedTopic === "feedback" || normalizedTopic === "business") {
    return "work";
  }
  return "consultation";
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const resolved = (await searchParams) ?? {};
  const mockConfig: LeadMockUiConfig = {
    enabled: isApiMockFallbackEnabled(),
    defaultOutcome: getMockLeadResult(),
  };

  const [siteContact, projectsResponse] = await Promise.all([
    getPublicSiteContact(),
    getProjects({
      page: 1,
      limit: CATALOG_DISPLAY_LIMITS.selectorDropdownMax,
    }).catch(() => null),
  ]);

  const watchlistProjects = projectsResponse
    ? projectsResponse.data.map((project) => ({
        id: project.id,
        name: project.name,
        slug: project.slug,
      }))
    : [];

  return (
    <ContactPageClient
      mockConfig={mockConfig}
      siteContact={siteContact}
      initialTab={resolveInitialContactTab(resolved.tab, resolved.topic)}
      initialTopic={resolved.topic?.trim() || undefined}
      initialProjectName={resolved.project?.trim() || undefined}
      watchlistProjects={watchlistProjects}
    />
  );
}
