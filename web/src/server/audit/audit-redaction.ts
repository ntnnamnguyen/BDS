const SENSITIVE_KEY_PATTERN =
  /^(?:password|passwordHash|secret|token|tokenHash|apiKey|adminApiKey|authorization|cookie|set-cookie|phone|phoneNumber|phoneDisplay|email|message|fullName|interestData|customerName|internalNote|advisorNote|ipAddress|userAgent|bootstrapSecret|clientSecret|clientSecretHash|client_secret|accessToken|accessTokenHash|access_token|refreshToken|refreshTokenHash|refresh_token|codeHash|codeVerifier|code_verifier|authorizationCode)$/i;

export function redactAuditPayload(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (depth > 6) return "[TRUNCATED]";

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value
      .slice(0, 50)
      .map((item) => redactAuditPayload(item, depth + 1));
  }

  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(
      value as Record<string, unknown>,
    )) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = redactAuditPayload(nested, depth + 1);
      }
    }
    return out;
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  return "[UNSERIALIZABLE]";
}
