"use client";

import React, { useState } from "react";
import { KeyRound, Loader2, ShieldAlert } from "lucide-react";

import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import { useAdminAction } from "@/components/admin/use-admin-action";
import {
  approveOAuthAuthorizeAction,
  denyOAuthAuthorizeAction,
} from "@/features/mcp-oauth/actions";

interface AuthorizeConsentFormProps {
  clientName: string;
  redirectUri: string;
  scope: string;
  resource: string;
  actorEmail: string;
  actorName: string;
  oauthFields: {
    response_type: string;
    client_id: string;
    redirect_uri: string;
    code_challenge: string;
    code_challenge_method: string;
    scope: string;
    state?: string;
    resource?: string;
  };
}

export function AuthorizeConsentForm({
  clientName,
  redirectUri,
  scope,
  resource,
  actorEmail,
  actorName,
  oauthFields,
}: AuthorizeConsentFormProps) {
  const { isPending, runAction } = useAdminAction();
  const [error, setError] = useState<string | null>(null);

  let callbackOrigin = redirectUri;
  try {
    callbackOrigin = new URL(redirectUri).origin;
  } catch {
    // Keep raw string fallback
  }

  const buildFormData = () => {
    const fd = new FormData();
    fd.set("response_type", oauthFields.response_type);
    fd.set("client_id", oauthFields.client_id);
    fd.set("redirect_uri", oauthFields.redirect_uri);
    fd.set("code_challenge", oauthFields.code_challenge);
    fd.set("code_challenge_method", oauthFields.code_challenge_method);
    fd.set("scope", oauthFields.scope);
    if (oauthFields.state !== undefined) fd.set("state", oauthFields.state);
    if (oauthFields.resource !== undefined) {
      fd.set("resource", oauthFields.resource);
    }
    return fd;
  };

  const handleDecision = (decision: "approve" | "deny") => {
    setError(null);
    const fd = buildFormData();
    runAction(
      () =>
        decision === "approve"
          ? approveOAuthAuthorizeAction(fd)
          : denyOAuthAuthorizeAction(fd),
      {
        showErrorToast: false,
        refresh: false,
        onSuccess: (result) => {
          window.location.assign(result.redirectTo);
        },
        onError: (result) => setError(result.error),
      },
    );
  };

  return (
    <div className="w-full max-w-lg space-y-5 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="space-y-1 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#183930] text-white">
          <KeyRound size={20} aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">
          Ủy quyền kết nối Internal MCP
        </h1>
        <p className="text-xs text-slate-500">
          Xác nhận cấp quyền tạo và sửa bản nháp qua chuẩn OAuth 2.1 + PKCE.
        </p>
      </div>

      {error && <AdminErrorAlert message={error} />}

      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Ứng dụng yêu cầu</span>
          <span className="font-semibold text-slate-900 text-right">
            {clientName}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Callback origin</span>
          <span className="font-mono text-xs text-slate-800 break-all text-right">
            {callbackOrigin}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Tài khoản duyệt</span>
          <span className="text-slate-800 text-right">
            {actorName} ({actorEmail})
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Phạm vi (scope)</span>
          <span className="font-mono text-xs font-semibold text-[#183930]">
            {scope}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Tài nguyên</span>
          <span className="font-mono text-[11px] text-slate-700 break-all text-right">
            {resource}
          </span>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
        <ShieldAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          Kết nối này luôn bị khóa cứng ở vai trò <strong>EDITOR</strong> (chỉ
          tạo/chỉnh sửa bản nháp dự án, CSBH và bài viết). Ứng dụng{" "}
          <strong>không có quyền</strong> xuất bản, xóa dữ liệu, xem leads/quotes
          hoặc truy cập quản trị người dùng.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleDecision("deny")}
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Từ chối
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleDecision("approve")}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#183930] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#122b24] disabled:opacity-50"
        >
          {isPending && (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          )}
          Cho phép kết nối
        </button>
      </div>
    </div>
  );
}
