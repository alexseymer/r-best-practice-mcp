/**
 * The page and its two read-only JSON endpoints: GET / (practices, system status, setup), GET /api/practices and
 * GET /api/system. Assets are built once at start and served with gzip and an ETag.
 */
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { IncomingMessage, ServerResponse } from 'node:http';
import { kb } from '../data/knowledge-base.js';
import { toolsFor } from '../tools/schemas.js';
import { FILE_LIMITS } from '../check-files.js';
import type { BuildInfo, RouteHandler } from '../http-server.js';
import type { AnalyticsConfig } from '../http-config.js';
import { INDEX_HTML, socialTags } from './index-html.js';
import { APP_CSS } from './app-css.js';
import { APP_JS } from './app-js.js';
import { FONT_DISPLAY, FONT_TEXT } from './fonts.js';
import { OG_IMAGE } from './og-image.js';
import { analyticsJs, ANALYTICS_CSP } from './analytics-js.js';
import { privacyHtml } from './privacy-html.js';

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M16 1 29 8.5v15L16 31 3 23.5v-15z" fill="#2233c4"/><text x="16" y="23" font-family="system-ui,sans-serif" font-size="19" font-weight="800" text-anchor="middle" fill="#fff">R</text></svg>`;

export interface WebOptions {
  version: string;
  build?: BuildInfo;
  rateLimitPerMinute: number;
  maxBodyBytes: number;
  /** npm install spec for the local setup instructions. */
  localPackage: string;
  /** Public address of the server, for the absolute URLs of link previews. */
  publicUrl?: string;
  /** Absent = no analytics and no privacy notice. */
  analytics?: AnalyticsConfig;
  startedAt?: number;
}

interface Asset {
  type: string;
  body: Buffer;
  gzip: Buffer;
  etag: string;
}

function asset(type: string, content: string | Buffer): Asset {
  const body = typeof content === 'string' ? Buffer.from(content, 'utf8') : content;
  return {
    type,
    body,
    gzip: gzipSync(body),
    etag: `"${createHash('sha1').update(body).digest('hex').slice(0, 20)}"`,
  };
}

function serve(req: IncomingMessage, res: ServerResponse, item: Asset): void {
  res.setHeader('ETag', item.etag);
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Vary', 'Accept-Encoding');
  if (req.headers['if-none-match'] === item.etag) {
    res.writeHead(304);
    res.end();
    return;
  }
  const gzip = /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
  const body = gzip ? item.gzip : item.body;
  res.writeHead(200, {
    'Content-Type': item.type,
    'Content-Length': body.length,
    ...(gzip ? { 'Content-Encoding': 'gzip' } : {}),
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

export function createWebRoutes(options: WebOptions): RouteHandler {
  const startedAt = options.startedAt ?? Date.now();
  const html = 'text/html; charset=utf-8';
  const json = 'application/json; charset=utf-8';

  const practices = kb.listPractices({}).practices;
  const { analytics } = options;
  let page = INDEX_HTML.replace('<!--social-->', socialTags(options.publicUrl));
  if (analytics) {
    page = page
      .replace('>Source code</a>.', '>Source code</a>. <a href="/privacy">Legal and privacy notice</a>.')
      // Before app.js, which reports the first section as soon as it runs.
      .replace('<script src="/app.js"', '<script src="/analytics.js" defer></script>\n<script src="/app.js"');
  }
  const staticAssets = new Map<string, Asset>([
    ['/', asset(html, page)],
    ['/app.css', asset('text/css; charset=utf-8', APP_CSS)],
    ['/app.js', asset('text/javascript; charset=utf-8', APP_JS)],
    ['/favicon.svg', asset('image/svg+xml', FAVICON_SVG)],
    ['/og.png', asset('image/png', OG_IMAGE)],
    ['/fonts/display.woff2', asset('font/woff2', FONT_DISPLAY)],
    ['/fonts/text.woff2', asset('font/woff2', FONT_TEXT)],
    ['/api/practices', asset(json, JSON.stringify({ count: practices.length, practices }))],
  ]);

  if (analytics) {
    const script = analyticsJs(analytics.key, analytics.host);
    staticAssets.set('/analytics.js', asset('text/javascript; charset=utf-8', script));
    staticAssets.set('/privacy', asset(html, privacyHtml(analytics.contact)));
  }

  function systemInfo() {
    const automated = practices.filter((p) => p.enforcement === 'automated').length;
    const byWorkflow = new Map<string, number>();
    for (const p of practices) byWorkflow.set(p.workflow, (byWorkflow.get(p.workflow) ?? 0) + 1);

    return {
      status: 'ok',
      version: options.version,
      mode: 'remote',
      build: { commit: options.build?.commit ?? null, builtAt: options.build?.builtAt ?? null },
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      practices: {
        total: practices.length,
        automated,
        guidance: practices.length - automated,
        workflows: [...byWorkflow.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([id, count]) => ({ id, count })),
      },
      tools: toolsFor('remote').map((tool) => ({ name: tool.name, description: tool.description ?? '' })),
      limits: {
        rateLimitPerMinute: options.rateLimitPerMinute,
        maxBodyBytes: options.maxBodyBytes,
        maxFiles: FILE_LIMITS.maxFiles,
        maxFileBytes: FILE_LIMITS.maxFileBytes,
        maxTotalBytes: FILE_LIMITS.maxTotalBytes,
      },
      endpoints: { mcp: '/mcp', health: '/health' },
      localInstall: { package: options.localPackage, bin: 'r-best-practices-mcp' },
    };
  }

  return (req, res, url) => {
    const known = staticAssets.has(url.pathname) || url.pathname === '/api/system' || url.pathname === '/dashboard';
    if (!known) return false;

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method not allowed');
      return true;
    }

    if (url.pathname === '/dashboard') {
      res.writeHead(302, { Location: '/' });
      res.end();
      return true;
    }
    if (url.pathname === '/api/system') {
      const text = JSON.stringify(systemInfo());
      res.writeHead(200, {
        'Content-Type': json,
        'Content-Length': Buffer.byteLength(text),
        'Cache-Control': 'no-store',
      });
      res.end(req.method === 'HEAD' ? undefined : text);
      return true;
    }

    if (analytics && url.pathname === '/') res.setHeader('Content-Security-Policy', ANALYTICS_CSP);
    serve(req, res, staticAssets.get(url.pathname)!);
    return true;
  };
}
