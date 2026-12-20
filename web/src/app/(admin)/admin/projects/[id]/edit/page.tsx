import Link from "next/link";
import { notFound } from "next/navigation";

import { ProjectPageEditorClient } from "@/app/(admin)/admin/projects/[id]/edit/_components/ProjectPageEditorClient";
import { getAdminProject } from "@/features/projects/api.server";
import { getCurrentAdminActor } from "@/lib/admin-access.server";
import { getApiErrorMessage, isApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { hasAdminPermission } from "@/lib/rbac";
import {
  listProjectSalesPolicies,
  type ProjectSalesPolicyRecord,
} from "@/server/projects/sales-policy.service";

export const dynamic = "force-dynamic";

export default async function ProjectEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const showMockData = isApiMockFallbackEnabled();
  let project;

  try {
    project = await getAdminProject(id);
  } catch (error) {
    if (isApiError(error) && error.status === 404) notFound();

    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-8 text-red-700">
        <h1 className="text-lg font-bold">Không tải được dự án</h1>
        <p className="mt-2 text-sm">{getApiErrorMessage(error)}</p>
        <Link
          href="/admin/projects"
          className="mt-6 inline-block text-sm font-semibold underline"
        >
          Quay lại danh sách
        </Link>
      </div>
    );
  }

  const actor = await getCurrentAdminActor();
  const canPublish = actor
    ? hasAdminPermission(actor.role, "projects:publish")
    : false;
  const canDeleteDraft = actor
    ? hasAdminPermission(actor.role, "projects:delete_draft")
    : false;

  let initialSalesPolicies: ProjectSalesPolicyRecord[] = [];
  try {
    initialSalesPolicies = await listProjectSalesPolicies(project.id);
  } catch {
    initialSalesPolicies = [];
  }

  return (
    <ProjectPageEditorClient
      project={project}
      showMockData={showMockData}
      canPublish={canPublish}
      canDeleteDraft={canDeleteDraft}
      initialSalesPolicies={initialSalesPolicies}
    />
  );
}
