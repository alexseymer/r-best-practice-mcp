import { readHttpConfig } from '../../src/http-config';

describe('readHttpConfig', () => {
  it('has safe defaults', () => {
    expect(readHttpConfig({})).toEqual({
      port: 3000,
      host: '0.0.0.0',
      rateLimitPerMinute: 60,
      trustProxyHops: 0,
      allowedOrigins: [],
      localPackage: 'github:alexseymer/r-best-practice-mcp',
      build: { commit: undefined, builtAt: undefined },
    });
  });

  it('reads the settings from the environment', () => {
    const config = readHttpConfig({
      PORT: '8080',
      HOST: '127.0.0.1',
      RATE_LIMIT_PER_MINUTE: '10',
      TRUST_PROXY: '1',
      ALLOWED_ORIGINS: 'https://a.example, https://b.example',
      LOCAL_PACKAGE: 'r-best-practices-mcp@0.9.0',
      GIT_SHA: 'abc123',
      BUILD_TIME: '2026-11-23T10:00:00Z',
    });
    expect(config).toMatchObject({
      port: 8080,
      host: '127.0.0.1',
      rateLimitPerMinute: 10,
      trustProxyHops: 1,
      allowedOrigins: ['https://a.example', 'https://b.example'],
      localPackage: 'r-best-practices-mcp@0.9.0',
      build: { commit: 'abc123', builtAt: '2026-11-23T10:00:00Z' },
    });
  });

  it.each(['abc', '-5', '1.5', ''])('falls back to the default for the invalid value "%s"', (value) => {
    const config = readHttpConfig({ PORT: value, RATE_LIMIT_PER_MINUTE: value, TRUST_PROXY: value });
    expect(config.port).toBe(3000);
    expect(config.rateLimitPerMinute).toBe(60);
    expect(config.trustProxyHops).toBe(0);
  });

  describe('publicUrl', () => {
    it('reads PUBLIC_URL and drops the trailing slash', () => {
      expect(readHttpConfig({ PUBLIC_URL: 'https://mcp.example.org/' }).publicUrl).toBe('https://mcp.example.org');
    });

    it('falls back to RENDER_EXTERNAL_URL, which Render sets by itself', () => {
      expect(readHttpConfig({ RENDER_EXTERNAL_URL: 'https://x.onrender.com' }).publicUrl).toBe('https://x.onrender.com');
    });

    it('prefers PUBLIC_URL over RENDER_EXTERNAL_URL', () => {
      const config = readHttpConfig({ PUBLIC_URL: 'https://a.example', RENDER_EXTERNAL_URL: 'https://b.example' });
      expect(config.publicUrl).toBe('https://a.example');
    });

    it.each(['', 'not a url', 'javascript:alert(1)', 'ftp://host.example'])('ignores the invalid value "%s"', (value) => {
      expect(readHttpConfig({ PUBLIC_URL: value }).publicUrl).toBeUndefined();
    });
  });
});

describe('analytics settings', () => {
  it('needs both the key and the contact, and uses the EU host by default', () => {
    expect(readHttpConfig({}).analytics).toBeUndefined();
    expect(readHttpConfig({ POSTHOG_KEY: 'phc_x' }).analytics).toBeUndefined();
    expect(readHttpConfig({ PRIVACY_CONTACT: 'Jane Doe' }).analytics).toBeUndefined();
    expect(readHttpConfig({ POSTHOG_KEY: 'phc_x', PRIVACY_CONTACT: ' ' }).analytics).toBeUndefined();
    expect(readHttpConfig({ POSTHOG_KEY: 'phc_x', PRIVACY_CONTACT: 'Jane Doe' }).analytics).toEqual({
      key: 'phc_x',
      host: 'https://eu.i.posthog.com',
      contact: 'Jane Doe',
    });
  });
});
