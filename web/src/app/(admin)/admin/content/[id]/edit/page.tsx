import { notFound } from "next/navigation";

import { ArticleEditorClient } from "@/app/(admin)/admin/content/[id]/edit/_components/ArticleEditorClient";
import { getAdminArticleById } from "@/features/insights/content.server";
import type { AdminArticle } from "@/features/insights/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { isApiError } from "@/lib/api/errors";
import { hasAdminPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPermission("content:read");
  const { id } = await params;

  let article: AdminArticle;
  try {
    article = await getAdminArticleById(id);
  } catch (error) {
    if (isApiError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  }

  return (
    <ArticleEditorClient
      initialArticle={article}
      canPublish={hasAdminPermission(actor.role, "content:publish")}
    />
  );
}
