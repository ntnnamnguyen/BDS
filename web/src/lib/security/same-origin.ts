/**
 * Verifies that a mutating request's Origin header matches the Host / X-Forwarded-Host header.
 * Set `allowSafeMethods: true` in middleware/proxy contexts to bypass checks for GET/HEAD.
 */
export function hasValidSameOrigin(
  request: Pick<Request, "method" | "headers">,
  options?: { allowSafeMethods?: boolean },
): boolean {
  if (
    options?.allowSafeMethods &&
    (request.method === "GET" || request.method === "HEAD")
  ) {
    return true;
  }
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const requestHost =
      request.headers.get("x-forwarded-host")?.trim() ||
      request.headers.get("host")?.trim();
    return Boolean(requestHost && originHost === requestHost);
  } catch {
    return false;
  }
}
