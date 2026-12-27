"use server";

import { revalidatePath } from "next/cache";

import { siteConfig } from "@/config/site";
import {
  getCurrentAdminActor,
  requireAdminPermission,
} from "@/lib/admin-access.server";
import {
  getApiErrorMessage,
  logUnexpectedActionError,
} from "@/lib/api/errors";
import { isMcpOAuthEnabledFlag } from "@/lib/mcp/oauth";
import { getWorkerEnvString } from "@/server/cloudflare-env";
import {
  assertActiveD1AdminUser,
  buildAuthorizeRedirectUrl,
  createPreRegisteredOAuthClient,
  issueAuthorizationCode,
  revokeOAuthClient,
  revokeOAuthTokenById,
  validateAuthorizationRequest,
} from "@/server/mcp/oauth.service";

function readQueryFromFormData(
  formData: FormData,
): Record<string, string | undefined> {
  const get = (key: string) => {
    const val = formData.get(key);
    return typeof val === "string" && val.length > 0 ? val : undefined;
  };
  return {
    response_type: get("response_type"),
    client_id: get("client_id"),
    redirect_uri: get("redirect_uri"),
    code_challenge: get("code_challenge"),
    code_challenge_method: get("code_challenge_method"),
    scope: get("scope"),
    state: get("state"),
    resource: get("resource"),
  };
}

export async function approveOAuthAuthorizeAction(
  formData: FormData,
): Promise<{ success: true; redirectTo: string } | { success: false; error: string }> {
  try {
    if (!isMcpOAuthEnabledFlag(getWorkerEnvString("MCP_OAUTH_ENABLED"))) {
      return {
        success: false,
        error: "OAuth 2.1 cho Internal MCP đang tạm tắt.",
      };
    }

    const actor = await getCurrentAdminActor();
    if (!actor) {
      return {
        success: false,
        error: "Vui lòng đăng nhập quản trị trước khi cấp quyền OAuth.",
      };
    }

    await assertActiveD1AdminUser(actor.id);
    const validated = await validateAuthorizationRequest(
      readQueryFromFormData(formData),
      siteConfig.url,
    );
    if (!validated.ok) {
      return { success: false, error: validated.message };
    }

    const issued = await issueAuthorizationCode(validated.request, actor);
    return { success: true, redirectTo: issued.redirectUrl };
  } catch (error: unknown) {
    logUnexpectedActionError("approveOAuthAuthorizeAction", error);
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể cấp mã ủy quyền OAuth."),
    };
  }
}

export async function denyOAuthAuthorizeAction(
  formData: FormData,
): Promise<{ success: true; redirectTo: string } | { success: false; error: string }> {
  try {
    if (!isMcpOAuthEnabledFlag(getWorkerEnvString("MCP_OAUTH_ENABLED"))) {
      return {
        success: false,
        error: "OAuth 2.1 cho Internal MCP đang tạm tắt.",
      };
    }

    const actor = await getCurrentAdminActor();
    if (!actor) {
      return {
        success: false,
        error: "Vui lòng đăng nhập quản trị trước khi thao tác.",
      };
    }

    const validated = await validateAuthorizationRequest(
      readQueryFromFormData(formData),
      siteConfig.url,
    );
    if (!validated.ok) {
      return { success: false, error: validated.message };
    }

    const redirectTo = buildAuthorizeRedirectUrl(validated.request.redirectUri, {
      error: "access_denied",
      error_description: "Người dùng đã từ chối cấp quyền.",
      state: validated.request.state,
    });
    return { success: true, redirectTo };
  } catch (error: unknown) {
    logUnexpectedActionError("denyOAuthAuthorizeAction", error);
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể xử lý từ chối OAuth."),
    };
  }
}

export async function createOAuthClientAction(formData: FormData): Promise<
  | {
      success: true;
      client: {
        id: string;
        clientId: string;
        clientSecret: string;
        clientName: string;
        redirectUris: string[];
        authMethod: string;
        createdAt: string;
      };
    }
  | { success: false; error: string }
> {
  try {
    const actor = await requireAdminPermission("users:manage");
    const clientName =
      typeof formData.get("clientName") === "string"
        ? String(formData.get("clientName")).trim()
        : "";
    const rawUris =
      typeof formData.get("redirectUris") === "string"
        ? String(formData.get("redirectUris"))
        : "";
    const redirectUris = rawUris
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);

    const client = await createPreRegisteredOAuthClient(
      { clientName, redirectUris },
      actor,
    );
    revalidatePath("/admin/oauth");
    return { success: true, client };
  } catch (error: unknown) {
    logUnexpectedActionError("createOAuthClientAction", error);
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể tạo OAuth client mới."),
    };
  }
}

export async function revokeOAuthClientAction(
  id: string,
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const actor = await requireAdminPermission("users:manage");
    await revokeOAuthClient(id, actor);
    revalidatePath("/admin/oauth");
    return { success: true };
  } catch (error: unknown) {
    logUnexpectedActionError("revokeOAuthClientAction", error);
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể thu hồi OAuth client."),
    };
  }
}

export async function revokeOAuthTokenAction(
  id: string,
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const actor = await requireAdminPermission("users:manage");
    await revokeOAuthTokenById(id, actor);
    revalidatePath("/admin/oauth");
    return { success: true };
  } catch (error: unknown) {
    logUnexpectedActionError("revokeOAuthTokenAction", error);
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể thu hồi OAuth token."),
    };
  }
}
