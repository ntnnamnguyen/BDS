import "server-only";

import { env as workerEnv } from "cloudflare:workers";

function getSecret(key: string): string {
  const fromWorker = (workerEnv as unknown as Record<string, unknown>)[key];
  if (typeof fromWorker === "string" && fromWorker.trim()) {
    return fromWorker.trim();
  }
  return process.env[key]?.trim() ?? "";
}

export async function verifyTurnstileToken(input: {
  token: string;
  remoteIp?: string;
  expectedAction?: string;
}): Promise<{ ok: true; skipped?: boolean } | { ok: false; error: string }> {
  const secret = getSecret("TURNSTILE_SECRET_KEY");
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";

  // If Turnstile is not yet configured in local dev or staging without sitekey, allow graceful bypass only when secret is unset
  if (!secret || !siteKey) {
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
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret,
          response: token,
          ...(input.remoteIp ? { remoteip: input.remoteIp } : {}),
        }),
      },
    );

    if (!response.ok) {
      return {
        ok: false,
        error: "Không thể xác minh Turnstile lúc này. Vui lòng thử lại.",
      };
    }

    const result = (await response.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
    };

    if (result.success !== true) {
      return {
        ok: false,
        error: "Xác minh Turnstile không hợp lệ hoặc đã hết hạn.",
      };
    }

    if (
      input.expectedAction &&
      result.action &&
      result.action !== input.expectedAction
    ) {
      return {
        ok: false,
        error: "Phiên xác minh không khớp hành động biểu mẫu.",
      };
    }

    const allowedHostnames = getSecret("TURNSTILE_HOSTNAMES")
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);

    if (allowedHostnames.length > 0) {
      const hostname = (result.hostname ?? "").trim().toLowerCase();
      if (!allowedHostnames.includes(hostname)) {
        return {
          ok: false,
          error: "Tên miền xác minh Turnstile không được phép.",
        };
      }
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Lỗi kết nối khi xác minh Cloudflare Turnstile.",
    };
  }
}
