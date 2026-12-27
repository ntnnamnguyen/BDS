"use client";

import React, { useState } from "react";
import { Copy, KeyRound, Plus, Trash2 } from "lucide-react";

import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import {
  adminInputClass,
  adminLabelClass,
  adminPrimaryButtonClass,
} from "@/components/admin/form-styles";
import { useAdminAction } from "@/components/admin/use-admin-action";
import {
  createOAuthClientAction,
  revokeOAuthClientAction,
  revokeOAuthTokenAction,
} from "@/features/mcp-oauth/actions";

interface OAuthClientItem {
  id: string;
  clientId: string;
  clientName: string;
  authMethod: string;
  redirectUris: string[];
  isDynamic: boolean;
  revokedAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

interface OAuthTokenItem {
  id: string;
  clientId: string;
  clientName: string;
  userEmail: string;
  userName: string;
  scope: string;
  expiresAt: string;
  refreshExpiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

export function McpOAuthAdminClient({
  clients,
  tokens,
  internalMcpUrl,
}: {
  clients: OAuthClientItem[];
  tokens: OAuthTokenItem[];
  internalMcpUrl: string;
}) {
  const { isPending, runAction } = useAdminAction();
  const [clientName, setClientName] = useState("");
  const [redirectUris, setRedirectUris] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [createdSecret, setCreatedSecret] = useState<{
    clientName: string;
    clientId: string;
    clientSecret: string;
  } | null>(null);

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard API may be unavailable on non-secure origins
    }
  };

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const fd = new FormData();
    fd.set("clientName", clientName);
    fd.set("redirectUris", redirectUris);

    runAction(() => createOAuthClientAction(fd), {
      showErrorToast: false,
      successMessage: "Đã tạo OAuth client mới. Hãy lưu lại client_secret ngay.",
      onSuccess: (res) => {
        setCreatedSecret({
          clientName: res.client.clientName,
          clientId: res.client.clientId,
          clientSecret: res.client.clientSecret,
        });
        setClientName("");
        setRedirectUris("");
      },
      onError: (res) => setFormError(res.error),
    });
  };

  const handleRevokeClient = (client: OAuthClientItem) => {
    runAction(() => revokeOAuthClientAction(client.id), {
      successMessage: `Đã thu hồi ứng dụng ${client.clientName} và toàn bộ token liên quan.`,
    });
  };

  const handleRevokeToken = (token: OAuthTokenItem) => {
    runAction(() => revokeOAuthTokenAction(token.id), {
      successMessage: `Đã thu hồi token của ${token.clientName}.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <KeyRound size={16} className="text-[#183930]" aria-hidden="true" />
          Endpoint kết nối Internal MCP (OAuth 2.1 + PKCE S256)
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <code className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-mono text-slate-800 break-all">
            {internalMcpUrl}
          </code>
          <button
            type="button"
            onClick={() => handleCopy(internalMcpUrl)}
            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Copy size={12} aria-hidden="true" />
            Sao chép URL
          </button>
        </div>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Tạo Pre-registered Confidential Client
          </h2>
          <p className="text-xs text-slate-500">
            Dành cho hộp thoại kết nối có ô Client ID & Client Secret (Gemini,
            ChatGPT, Claude). Hệ thống chỉ hiển thị Client Secret 1 lần duy nhất.
          </p>
        </div>

        {formError && <AdminErrorAlert message={formError} />}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="oauth-client-name" className={adminLabelClass}>
              Tên ứng dụng
            </label>
            <input
              id="oauth-client-name"
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={clientName}
              disabled={isPending}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Gemini Web Connector"
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="oauth-redirect-uris" className={adminLabelClass}>
              Redirect URIs (mỗi dòng 1 URL, tối đa 20)
            </label>
            <textarea
              id="oauth-redirect-uris"
              required
              rows={2}
              value={redirectUris}
              disabled={isPending}
              onChange={(e) => setRedirectUris(e.target.value)}
              placeholder="https://example.com/oauth/callback"
              className={adminInputClass}
            />
          </div>
        </div>

        <div>
          <button
            type="submit"
            disabled={isPending}
            className={adminPrimaryButtonClass}
          >
            <Plus size={16} aria-hidden="true" />
            Tạo Client OAuth
          </button>
        </div>

        {createdSecret && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2 text-xs text-emerald-950">
            <p className="font-bold">
              Đã tạo {createdSecret.clientName} — hãy lưu lại Client Secret ngay
              (sẽ không hiển thị lại):
            </p>
            <div className="space-y-1.5 font-mono break-all">
              <div className="flex flex-wrap items-center gap-2">
                <span>client_id: {createdSecret.clientId}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(createdSecret.clientId)}
                  className="rounded border border-emerald-300 bg-white px-2 py-0.5 font-sans text-[11px] hover:bg-emerald-100"
                >
                  Copy
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span>client_secret: {createdSecret.clientSecret}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(createdSecret.clientSecret)}
                  className="rounded border border-emerald-300 bg-white px-2 py-0.5 font-sans text-[11px] hover:bg-emerald-100"
                >
                  Copy
                </button>
              </div>
            </div>
          </div>
        )}
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            Ứng dụng OAuth ({clients.length})
          </h2>
        </div>
        <table className="w-full min-w-[760px] text-left border-collapse text-sm">
          <thead className="bg-slate-50 border-b text-slate-500 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-3 font-semibold">Ứng dụng / Client ID</th>
              <th className="px-6 py-3 font-semibold">Loại</th>
              <th className="px-6 py-3 font-semibold">Redirect URIs</th>
              <th className="px-6 py-3 font-semibold">Trạng thái</th>
              <th className="px-6 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {clients.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-8 text-center text-xs text-slate-500"
                >
                  Chưa có ứng dụng OAuth nào được đăng ký.
                </td>
              </tr>
            ) : (
              clients.map((client) => (
                <tr key={client.id}>
                  <td className="px-6 py-3">
                    <div className="font-semibold text-slate-900">
                      {client.clientName}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500 break-all">
                      {client.clientId}
                    </div>
                  </td>
                  <td className="px-6 py-3 text-xs">
                    <span className="inline-flex rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700">
                      {client.isDynamic ? "DCR" : "Pre-registered"}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-[11px] font-mono text-slate-600 break-all">
                    {client.redirectUris.join(", ")}
                  </td>
                  <td className="px-6 py-3 text-xs">
                    {client.revokedAt ? (
                      <span className="text-red-700 font-medium">Đã thu hồi</span>
                    ) : (
                      <span className="text-emerald-700 font-medium">
                        Đang hoạt động
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-right">
                    {!client.revokedAt && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleRevokeClient(client)}
                        className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        <Trash2 size={12} aria-hidden="true" />
                        Thu hồi
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            Phiên token đang hoạt động ({tokens.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Bao gồm cả các phiên access token đã hết hạn nhưng refresh token 30 ngày vẫn còn hiệu lực.
          </p>
        </div>
        <table className="w-full min-w-[760px] text-left border-collapse text-sm">
          <thead className="bg-slate-50 border-b text-slate-500 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-3 font-semibold">Ứng dụng</th>
              <th className="px-6 py-3 font-semibold">Người duyệt</th>
              <th className="px-6 py-3 font-semibold">Scope</th>
              <th className="px-6 py-3 font-semibold">Hạn Access / Refresh</th>
              <th className="px-6 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tokens.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-8 text-center text-xs text-slate-500"
                >
                  Không có phiên token nào đang hoạt động.
                </td>
              </tr>
            ) : (
              tokens.map((token) => (
                <tr key={token.id}>
                  <td className="px-6 py-3 font-semibold text-slate-900">
                    {token.clientName}
                  </td>
                  <td className="px-6 py-3 text-xs text-slate-700">
                    {token.userName} ({token.userEmail})
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-[#183930]">
                    {token.scope}
                  </td>
                  <td className="px-6 py-3 text-xs text-slate-600 space-y-0.5">
                    <div>
                      <span className="text-slate-400">Access:</span>{" "}
                      {new Date(token.expiresAt).toLocaleString("vi-VN")}
                    </div>
                    {token.refreshExpiresAt && (
                      <div>
                        <span className="text-slate-400">Refresh:</span>{" "}
                        {new Date(token.refreshExpiresAt).toLocaleString("vi-VN")}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleRevokeToken(token)}
                      className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      Thu hồi token
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
