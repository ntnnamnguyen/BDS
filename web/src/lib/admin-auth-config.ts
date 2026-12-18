export const ADMIN_SESSION_COOKIE = "he_admin_session";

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
