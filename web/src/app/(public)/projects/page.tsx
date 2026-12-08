import { ProjectsExplorer } from "@/features/projects/components/ProjectsExplorer";
import { getProjects } from "@/features/projects/api.server";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Dự án bất động sản Hà Nội được phân tích",
  description:
    "Danh mục dự án bất động sản Hà Nội được phân tích về pháp lý, dữ liệu thị trường, dòng tiền và các kịch bản rủi ro trước khi đầu tư.",
  path: "/projects",
});

export default async function ProjectsPage() {
  const { data: projects } = await getProjects({ page: 1, limit: 100 });

  return (
    <ProjectsExplorer
      projects={projects}
      showMockData={isApiMockFallbackEnabled()}
    />
  );
}
