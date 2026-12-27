import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";

import { AuthorizeConsentForm } from "@/app/(admin-auth)/admin/oauth/authorize/AuthorizeConsentForm";
import { siteConfig } from "@/config/site";
import { getCurrentAdminActor } from "@/lib/admin-access.server";
import { getApiErrorMessage } from "@/lib/api/errors";
import { isMcpOAuthEnabledFlag } from "@/lib/mcp/oauth";
import { getWorkerEnvString } from "@/server/cloudflare-env";
import {
  assertActiveD1AdminUser,
  validateAuthorizationRequest,
} from "@/server/mcp/oauth.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ủy quyền MCP (OAuth 2.1) | Hồ Sơ Chung Cư",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nocache: true,
  },
};

function buildCurrentAuthorizePath(
  rawQuery: Record<string, string | string[] | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(rawQuery)) {
    if (Array.isArray(value)) {
      if (value[0] !== undefined) params.set(key, value[0]);
    } else if (value !== undefined) {
      params.set(key, value);
    }
  }
  const qs = params.toString();
  return qs ? `/admin/oauth/authorize?${qs}` : "/admin/oauth/authorize";
}

function ErrorCard({ title, message }: { title: string; message: string }) {
  return (
    <div className="w-full max-w-lg space-y-4 rounded-2xl border border-red-200 bg-white p-8 shadow-sm">
      <div className="flex items-start gap-3 text-red-700">
        <AlertTriangle size={22} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <h1 className="text-lg font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-600">{message}</p>
        </div>
      </div>
    </div>
  );
}

export default async function OAuthAuthorizePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawQuery = (await searchParams) ?? {};
  const actor = await getCurrentAdminActor();
  if (!actor) {
    const nextPath = buildCurrentAuthorizePath(rawQuery);
    redirect(`/admin/login?next=${encodeURIComponent(nextPath)}`);
  }

  return (
    <main className="min-h-screen bg-[#F5F3EE] text-slate-900 flex items-center justify-center p-4">
      {await renderContent(rawQuery, actor)}
    </main>
  );
}

async function renderContent(
  rawQuery: Record<string, string | string[] | undefined>,
  actor: NonNullable<Awaited<ReturnType<typeof getCurrentAdminActor>>>,
) {
  if (!isMcpOAuthEnabledFlag(getWorkerEnvString("MCP_OAUTH_ENABLED"))) {
    return (
      <ErrorCard
        title="OAuth 2.1 đang tạm tắt"
        message="Hệ thống đã tắt tạm thời kết nối OAuth cho Internal MCP Server."
      />
    );
  }

  try {
    await assertActiveD1AdminUser(actor.id);
  } catch (error) {
    return (
      <ErrorCard
        title="Cần đăng nhập tài khoản D1 thực"
        message={getApiErrorMessage(
          error,
          "Vui lòng đăng nhập bằng tài khoản quản trị trên Cloudflare D1 trước khi ủy quyền OAuth.",
        )}
      />
    );
  }

  const validated = await validateAuthorizationRequest(
    rawQuery,
    siteConfig.url,
  );
  if (!validated.ok) {
    return (
      <ErrorCard
        title="Yêu cầu ủy quyền không hợp lệ"
        message={validated.message}
      />
    );
  }

  const req = validated.request;
  const pick = (key: string): string | undefined => {
    const v = rawQuery[key];
    return Array.isArray(v) ? v[0] : v;
  };

  return (
    <AuthorizeConsentForm
      clientName={req.clientName}
      redirectUri={req.redirectUri}
      scope={req.scope}
      resource={req.resource}
      actorEmail={actor.email}
      actorName={actor.name}
      oauthFields={{
        response_type: "code",
        client_id: req.clientId,
        redirect_uri: req.redirectUri,
        code_challenge: req.codeChallenge,
        code_challenge_method: "S256",
        scope: req.scope,
        ...(req.state !== undefined ? { state: req.state } : {}),
        ...(pick("resource") !== undefined ? { resource: pick("resource") } : {}),
      }}
    />
  );
}
