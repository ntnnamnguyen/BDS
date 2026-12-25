import { ContactPageClient } from "@/features/leads/components/ContactPageClient";
import { getProjects } from "@/features/projects/api.server";
import { CATALOG_DISPLAY_LIMITS } from "@/features/projects/display-limits";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
} from "@/lib/env.server";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Trao đổi 1-1 & Nhận bảng tính dòng tiền",
  description:
    "Gửi nhu cầu dự án, vốn tự có hoặc chọn chế độ chỉ gửi PDF qua Zalo không gọi điện làm phiền trên Hồ Sơ Chung Cư.",
  path: "/contact",
});

interface ContactPageProps {
  searchParams?: Promise<{
    topic?: string;
    project?: string;
  }>;
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const resolved = (await searchParams) ?? {};
  const mockConfig: LeadMockUiConfig = {
    enabled: isApiMockFallbackEnabled(),
    defaultOutcome: getMockLeadResult(),
  };

  let watchlistProjects: Array<{ id: string; name: string; slug: string }> = [];
  try {
    const response = await getProjects({
      page: 1,
      limit: CATALOG_DISPLAY_LIMITS.selectorDropdownMax,
    });
    watchlistProjects = response.data.map((project) => ({
      id: project.id,
      name: project.name,
      slug: project.slug,
    }));
  } catch {
    watchlistProjects = [];
  }

  return (
    <ContactPageClient
      mockConfig={mockConfig}
      initialTopic={resolved.topic?.trim() || undefined}
      initialProjectName={resolved.project?.trim() || undefined}
      watchlistProjects={watchlistProjects}
    />
  );
}
