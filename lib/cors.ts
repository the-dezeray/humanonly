/**
 * CORS is part of the product: the SDK is meant to run on a publisher's own
 * origin. Reads are public; writes require an allowlisted origin.
 */

function normalise(origin: string) {
  return origin.trim().replace(/\/$/, "");
}

function configuredOrigins() {
  return (process.env.HUMANONLY_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map(normalise)
    .filter(Boolean);
}

function isLocalOrigin(origin: string) {
  try {
    const url = new URL(origin);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      (url.hostname === "localhost" ||
        url.hostname === "127.0.0.1" ||
        url.hostname === "[::1]")
    );
  } catch {
    return false;
  }
}

function requestHost(request: Request) {
  const forwarded = request.headers.get("x-forwarded-host");
  const host = forwarded?.split(",")[0]?.trim() || request.headers.get("host");
  if (host) return host;
  try {
    return new URL(request.url).host;
  } catch {
    return null;
  }
}

function isSameOrigin(origin: string, request: Request) {
  try {
    // Compare host, not scheme: Render terminates TLS at its proxy, so the
    // request URL can say http while the browser correctly sends https.
    return new URL(origin).host === requestHost(request);
  } catch {
    return false;
  }
}

export function isOriginAllowed(origin: string | null, request?: Request) {
  if (!origin || origin === "null") return false;
  const candidate = normalise(origin);
  // Same-origin requests always work, even before the owner has configured a
  // public origin allowlist. A browser cannot forge the Host it is talking to.
  if (request && isSameOrigin(candidate, request)) return true;
  return configuredOrigins().includes(candidate) || isLocalOrigin(candidate);
}

function baseHeaders() {
  return {
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
    vary: "origin",
  };
}

/** Public signed records can be read from any origin. */
export function readCorsHeaders(): Record<string, string> {
  return {
    ...baseHeaders(),
    "access-control-allow-origin": "*",
    "access-control-expose-headers": "x-humanonly-signature, x-humanonly-version",
  };
}

/**
 * Ingestion is write access. Echo only an allowlisted origin; without an
 * Origin header (server-side clients, curl) there is no browser boundary to
 * enforce.
 */
export function writeCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin");
  const headers = baseHeaders();
  if (!origin) return { ...headers, "access-control-allow-origin": "*" };
  if (isOriginAllowed(origin, request)) {
    return { ...headers, "access-control-allow-origin": origin };
  }
  return headers;
}

export function preflight(request: Request, mode: "read" | "write") {
  const origin = request.headers.get("origin");
  if (mode === "write" && origin && !isOriginAllowed(origin, request)) {
    return new Response(null, { status: 403, headers: writeCorsHeaders(request) });
  }
  return new Response(null, {
    status: 204,
    headers: mode === "read" ? readCorsHeaders() : writeCorsHeaders(request),
  });
}
