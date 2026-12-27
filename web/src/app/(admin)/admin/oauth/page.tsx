import type { Metadata } from "next";
import { KeyRound } from "lucide-react";

import { McpOAuthAdminClient } from "@/app/(admin)/admin/oauth/_components/McpOAuthAdminClient";
import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { absoluteUrl } from "@/config/site";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { getApiErrorMessage } from "@/lib/api/errors";
import { MCP_OAUTH_INTERNAL_PATH } from "@/lib/mcp/oauth";
import { listMcpOAuthClientsAndTokens } from "@/server/mcp/oauth.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kết nối MCP (OAuth 2.1) | Hồ Sơ Chung Cư",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminMcpOAuthPage() {
  await requireAdminPermission("users:manage");

  let data: Awaited<ReturnType<typeof listMcpOAuthClientsAndTokens>> = {
    clients: [],
    tokens: [],
  };
  let backendError: string | null = null;

  try {
    data = await listMcpOAuthClientsAndTokens();
  } catch (error) {
    backendError = getApiErrorMessage(
      error,
      "Không thể tải danh sách kết nối OAuth MCP.",
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Kết nối MCP (OAuth 2.1)"
        description="Quản lý ứng dụng AI kết nối tới Internal MCP Server. Mọi OAuth token đều bị khóa cứng quyền EDITOR (chỉ tạo/sửa nháp)."
        badge={
          <span className="inline-flex items-center gap-1.5 rounded bg-[#EDF3F0] px-3 py-1 text-xs font-bold text-[#183930] border border-[#C5D8CF]">
            <KeyRound size={14} aria-hidden="true" />
            {data.tokens.length} token đang hoạt động
          </span>
        }
      />

      {backendError ? (
        <AdminErrorAlert message={backendError} />
      ) : (
        <McpOAuthAdminClient
          clients={data.clients}
          tokens={data.tokens}
          internalMcpUrl={absoluteUrl(MCP_OAUTH_INTERNAL_PATH)}
        />
      )}
    </div>
  );
}
