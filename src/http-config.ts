/** Settings of the hosted HTTP server, read from environment variables. Every value has a safe default. */
export interface HttpConfig {
  port: number;
  host: string;
  /** Requests per minute and client for /mcp. 0 turns the limit off. */
  rateLimitPerMinute: number;
  /** Number of reverse proxies in front of the server whose X-Forwarded-For entry is trusted. 0 = none. */
  trustProxyHops: number;
  /** Extra origins allowed to call /mcp from a browser. The server's own origin is always allowed. */
  allowedOrigins: string[];
  /** npm install spec shown on the setup page for running the server locally. */
  localPackage: string;
  /** Public address of the server, without a trailing slash. Link previews need it for absolute URLs. Empty = unknown. */
  publicUrl?: string;
  /** PostHog analytics on the information page. Off when there is no project key. */
  analytics?: { key: string; host: string };
  /** Who is responsible for the hosted server, for the privacy notice. */
  privacyContact?: string;
  build: { commit?: string; builtAt?: string };
}

function integer(value: string | undefined, fallback: number, min = 0): number {
  if (value === undefined || value.trim() === '') return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= min ? parsed : fallback;
}

/** Accepts an http(s) address and returns its origin and path without a trailing slash; anything else gives undefined. */
function publicUrl(value: string | undefined): string | undefined {
  if (!value || value.trim() === '') return undefined;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    return (url.origin + url.pathname).replace(/\/+$/, '');
  } catch {
    return undefined;
  }
}

export function readHttpConfig(env: NodeJS.ProcessEnv = process.env): HttpConfig {
  return {
    port: integer(env.PORT, 3000, 0),
    host: env.HOST?.trim() || '0.0.0.0',
    rateLimitPerMinute: integer(env.RATE_LIMIT_PER_MINUTE, 60),
    trustProxyHops: integer(env.TRUST_PROXY, 0),
    allowedOrigins: (env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    localPackage: env.LOCAL_PACKAGE?.trim() || 'github:alexseymer/r-best-practice-mcp',
    // Render sets RENDER_EXTERNAL_URL on its own, so the hosted instance needs no setting.
    publicUrl: publicUrl(env.PUBLIC_URL) ?? publicUrl(env.RENDER_EXTERNAL_URL),
    analytics: env.POSTHOG_KEY?.trim()
      ? { key: env.POSTHOG_KEY.trim(), host: env.POSTHOG_HOST?.trim() || 'https://eu.i.posthog.com' }
      : undefined,
    privacyContact: env.PRIVACY_CONTACT?.trim() || undefined,
    build: {
      commit: env.GIT_SHA?.trim() || undefined,
      builtAt: env.BUILD_TIME?.trim() || undefined,
    },
  };
}
