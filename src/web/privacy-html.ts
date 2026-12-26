/**
 * The privacy notice, served at /privacy when analytics is on. It describes what this server and the PostHog settings in
 * analytics-js.ts do, so change it together with them. It also assumes that the PostHog project discards IP addresses.
 */
function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function privacyHtml(contact: string): string {
  const controller = escapeHtml(contact).replace(/\r?\n/g, '<br>');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Legal and privacy notice: R Best Practices MCP</title>
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/app.css">
</head>
<body>
<header class="top">
  <div class="wrap top-row">
    <a class="brand" href="/"><span class="brand-hex" aria-hidden="true">R</span><span class="brand-name">Best Practices MCP</span></a>
  </div>
</header>

<main class="page wrap">
  <h1 class="page-title">Legal and privacy notice</h1>
  <p class="intro">Who runs this website, and what happens to your data when you use this website and the hosted MCP server. Last updated: 22 December 2026.</p>

  <h2>Who is responsible</h2>
  <p>This website and the hosted MCP server are run by:</p>
  <p>${controller}</p>

  <h2>Website analytics</h2>
  <p>We use PostHog, a service of PostHog Inc., to see how this website is used and to improve it. Your data is sent to PostHog's cloud in the EU. PostHog processes it on our behalf.</p>
  <ul>
    <li><strong>What is collected:</strong> the page and sections you open, whether you copy a setup configuration and for which client, the referring page, your browser, operating system, device type and screen size, the time, and a random identifier.</li>
    <li><strong>IP address:</strong> PostHog receives it with each request and may derive an approximate location (country and city) from it. It is not stored with the analytics data.</li>
    <li><strong>No cookies:</strong> the analytics script stores nothing in your browser. The random identifier is kept in memory only and is gone when you close or reload the page.</li>
    <li><strong>No session recording</strong>, and we do not try to identify you.</li>
  </ul>
  <p>The legal basis is our legitimate interest in understanding and improving this website (Art. 6(1)(f) GDPR).</p>
  <p>PostHog Inc. is based in the United States, so access from outside the EU cannot be ruled out. Such transfers are covered by the safeguards in <a href="https://posthog.com/dpa" rel="noopener">PostHog's data processing agreement</a>. See also <a href="https://posthog.com/privacy" rel="noopener">PostHog's privacy policy</a>.</p>
  <p>Analytics events are kept for the retention period of our PostHog plan and then deleted.</p>

  <h2>Server operation</h2>
  <p>To answer a request, the server processes your IP address. It keeps it in memory for a short time to limit the number of requests to the MCP endpoint. The application log records the request method, path, status code and duration, not your IP address. The hosting provider or web server in front of the application may keep its own logs, including IP addresses, for operation and security. The legal basis is our legitimate interest in running a secure service (Art. 6(1)(f) GDPR).</p>

  <h2>MCP requests</h2>
  <p>Files that your assistant sends to <code>check_files</code> are checked in memory and are neither stored nor logged. MCP requests are not tracked by PostHog. Your AI assistant has its own privacy terms.</p>

  <h2>Your rights</h2>
  <p>You can ask for access to, correction or deletion of your personal data, ask us to restrict its processing, and object to processing based on legitimate interest. Because we do not identify visitors, we may be unable to find data that belongs to you. You can also complain to a data protection supervisory authority.</p>
  <p>To opt out of analytics, turn on Do Not Track or Global Privacy Control in your browser. PostHog is then not loaded at all. A content blocker that blocks <code>posthog.com</code> has the same effect.</p>

  <p><a href="/">Back to the start page</a></p>
</main>
</body>
</html>
`;
}
