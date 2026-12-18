import "server-only";

import { getWorkerEnvString } from "@/server/cloudflare-env";

interface TurnstileSiteverifyResponse {
  success?: boolean;
  action?: string;
  hostname?: string;
}

const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

async function postTurnstileSiteverify(
  secret: string,
  token: string,
  remoteIp?: string,
): Promise<{ ok: true; result: TurnstileSiteverifyResponse } | { ok: false; error: string }> {
  const response = await fetch(TURNSTILE_VERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      secret,
      response: token,
      ...(remoteIp ? { remoteip: remoteIp } : {}),
    }),
  });

  if (!response.ok) {
    return {
      ok: false,
      error: "Không thể xác minh Turnstile lúc này. Vui lòng thử lại.",
    };
  }

  const result = (await response.json()) as TurnstileSiteverifyResponse;
  return { ok: true, result };
}

function isAllowedTurnstileHostname(hostname: string | undefined): boolean {
  const allowedHostnames = getWorkerEnvString("TURNSTILE_HOSTNAMES")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  if (allowedHostnames.length === 0) return true;

  const normalized = (hostname ?? "").trim().toLowerCase();
  return allowedHostnames.includes(normalized);
}

/**
 * Verifies a Cloudflare Turnstile token against Cloudflare's siteverify endpoint.
 * Fails closed in production when Turnstile credentials are missing.
 */
export async function verifyTurnstileToken(input: {
  token: string;
  remoteIp?: string;
  expectedAction?: string;
}): Promise<{ ok: true; skipped?: boolean } | { ok: false; error: string }> {
  const secret = getWorkerEnvString("TURNSTILE_SECRET_KEY");
  const siteKey = getWorkerEnvString("NEXT_PUBLIC_TURNSTILE_SITE_KEY");

  if (!secret || !siteKey) {
    if (process.env.NODE_ENV === "production") {
      return {
        ok: false,
        error: "Hệ thống xác minh chống bot chưa được cấu hình.",
      };
    }
    return { ok: true, skipped: true };
  }

  const token = input.token.trim();
  if (!token) {
    return {
      ok: false,
      error: "Vui lòng hoàn thành xác minh chống bot trước khi gửi.",
    };
  }

  try {
    const verification = await postTurnstileSiteverify(
      secret,
      token,
      input.remoteIp,
    );
    if (!verification.ok) return verification;

    const { result } = verification;
    if (result.success !== true) {
      return {
        ok: false,
        error: "Xác minh Turnstile không hợp lệ hoặc đã hết hạn.",
      };
    }

    if (input.expectedAction && result.action !== input.expectedAction) {
      return {
        ok: false,
        error: "Phiên xác minh không khớp hành động biểu mẫu.",
      };
    }

    if (!isAllowedTurnstileHostname(result.hostname)) {
      return {
        ok: false,
        error: "Tên miền xác minh Turnstile không được phép.",
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Lỗi kết nối khi xác minh Cloudflare Turnstile.",
    };
  }
}
