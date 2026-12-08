import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getAdminProject } from "@/features/projects/api.server";
import { ProjectDetailView } from "@/features/projects/components/ProjectDetailView";
import type { ProjectDetail } from "@/features/projects/schemas";
import { isApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Xem trước dự án",
  robots: { index: false, follow: false, noarchive: true, nocache: true },
};

export default async function AdminProjectPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let project: ProjectDetail;
  try {
    project = await getAdminProject(id);
  } catch (error) {
    if (isApiError(error) && error.status === 404) notFound();
    throw error;
  }

  return (
    <ProjectDetailView
      project={project}
      preview
      showMockData={isApiMockFallbackEnabled()}
    />
  );
}
