/**
 * Verifies that a mutating request's Origin / Referer header matches the Host header
 * and rejects explicit `Sec-Fetch-Site: cross-site` requests.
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

  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return false;
  }

  const requestHost =
    request.headers.get("host")?.trim() ||
    request.headers.get("x-forwarded-host")?.trim();
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      return Boolean(requestHost && originHost === requestHost);
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refererHost = new URL(referer).host;
      return Boolean(requestHost && refererHost === requestHost);
    } catch {
      return false;
    }
  }

  return true;
}
