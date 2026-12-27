export const ADMIN_SESSION_COOKIE = "he_admin_session";

const MIN_BOOTSTRAP_SECRET_LENGTH = 16;

function isPlaceholderSecret(value: string): boolean {
  return /^(?:replace|change)(?:[-_\s]|$)/i.test(value.trim());
}

/**
 * Returns true when legacy HTTP Basic Auth transitional mode is explicitly enabled.
 */
export function isBasicAuthTransitionalMode(): boolean {
  return process.env.ADMIN_AUTH_MODE?.trim() === "basic";
}

/**
 * Returns true only in non-production environments when admin auth bypass is explicitly opted in.
 */
export function isDevAuthBypassEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.ADMIN_UI_AUTH_DISABLED === "true"
  );
}

/**
 * Returns the configured bootstrap secret if valid (>= 16 chars, non-placeholder), else null.
 */
export function getConfiguredAdminBootstrapSecret(): string | null {
  const raw = process.env.ADMIN_BOOTSTRAP_SECRET?.trim() ?? "";
  if (raw.length < MIN_BOOTSTRAP_SECRET_LENGTH || isPlaceholderSecret(raw)) {
    return null;
  }
  return raw;
}

/**
 * In production, first-admin web bootstrap is allowed ONLY when ADMIN_BOOTSTRAP_SECRET is configured.
 * In development/test, web bootstrap remains available for local setup (still verified if secret is set).
 */
export function isAdminWebBootstrapAllowed(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return getConfiguredAdminBootstrapSecret() !== null;
}

/**
 * Sanitizes `?next=` redirect targets to stay strictly inside `/admin` (blocking `/admin/../` escapes).
 */
export function sanitizeAdminNextPath(rawNext: unknown): string {
  if (typeof rawNext !== "string") return "/admin";
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/admin") || trimmed.startsWith("//")) {
    return "/admin";
  }

  try {
    const parsed = new URL(trimmed, "https://local.invalid");
    if (
      parsed.origin !== "https://local.invalid" ||
      !parsed.pathname.startsWith("/admin") ||
      parsed.pathname === "/admin/login"
    ) {
      return "/admin";
    }
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return "/admin";
  }
}
