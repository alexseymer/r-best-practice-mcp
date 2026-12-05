/** The page shell. Scripts and styles are separate files, so the Content-Security-Policy can stay at 'self'. */
export const INDEX_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>R Best Practices MCP: check R projects against best practices</title>
<meta name="description" content="A free MCP server that lets your AI assistant check R projects (analysis, package, Shiny, Quarto) against sourced best practices, explain each one and create a standard project. No R needed on the server.">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/app.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>

<header class="top">
  <div class="wrap">
    <h1>R Best Practices <span class="mcp">MCP</span></h1>
    <p class="lead">Your AI assistant knows R syntax. This free MCP server teaches it what a well-built R project looks like: it checks data analyses, packages, Shiny apps and Quarto documents against sourced best practices, explains each finding and creates standard projects. It reads files and never runs R.</p>
    <p class="cta">
      <a class="btn primary" href="#setup">Connect in two minutes</a>
      <a class="btn" href="#practices">Browse the practices</a>
    </p>
    <div class="tabs" role="tablist" aria-label="Sections">
      <button class="tab" role="tab" id="tab-overview" aria-controls="panel-overview" aria-selected="true" data-tab="overview">Overview</button>
      <button class="tab" role="tab" id="tab-practices" aria-controls="panel-practices" aria-selected="false" tabindex="-1" data-tab="practices">Practices</button>
      <button class="tab" role="tab" id="tab-system" aria-controls="panel-system" aria-selected="false" tabindex="-1" data-tab="system">System</button>
      <button class="tab" role="tab" id="tab-setup" aria-controls="panel-setup" aria-selected="false" tabindex="-1" data-tab="setup">Setup</button>
    </div>
  </div>
</header>

<main id="main" class="wrap">
  <noscript><p class="notice">This page needs JavaScript to show the practices, the system status and the setup instructions. The MCP server itself does not need it.</p></noscript>

  <section class="panel" id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" tabindex="0">
    <h2 class="sr-only">Overview</h2>

    <div class="cards">
      <div class="card"><h3>Check</h3><p class="small">Point your assistant at a project. It reports findings with file, line, severity and a suggested fix, for example a <code>.gitignore</code> that hides <code>renv.lock</code>.</p></div>
      <div class="card"><h3>Explain</h3><p class="small">Every one of the <span data-count="total">many</span> practices has a reason, a bad and a good example, and links to its sources.</p></div>
      <div class="card"><h3>Create</h3><p class="small">Start a package, Shiny app, Quarto, R Markdown or analysis project that already passes the checks.</p></div>
    </div>

    <h3 class="section">How it works</h3>
    <ol class="steps">
      <li><strong>Connect</strong> your assistant to the hosted URL or run the server on your computer. See <a href="#setup">Setup</a>.</li>
      <li><strong>Ask</strong> something like "check this project against R best practices".</li>
      <li><strong>Fix</strong> what it finds. Each finding says why it matters and links to the practice.</li>
    </ol>
    <pre class="example" aria-label="Example finding">renv-gitignore-overreach  (important, dependency)
Consider committing renv.lock: .gitignore ignores it,
so collaborators cannot restore the environment.</pre>

    <h3 class="section">What makes it different</h3>
    <ul class="usp">
      <li><strong>Rules, not execution.</strong> It checks the files of a project statically. It needs no R, so it works anywhere, including the hosted URL.</li>
      <li><strong>Sourced.</strong> Each practice cites the tidyverse style guide, R Packages, Mastering Shiny, the Quarto documentation or similar. Where sources disagree, the practice says so.</li>
      <li><strong>Honest about uncertainty.</strong> <span data-count="automated">Many</span> practices are checked automatically. Heuristics are capped at "recommended" and worded "Consider ...". The rest is guidance only.</li>
      <li><strong>Four project types.</strong> Data analysis, R packages, Shiny apps, Quarto and R Markdown.</li>
      <li><strong>Safe to host.</strong> In hosted mode it only checks the files you send. It never reads its own disk and never logs argument values.</li>
      <li><strong>Free and small.</strong> Three tools, MIT licensed, no account.</li>
    </ul>

    <h3 class="section">Why not just use documentation search?</h3>
    <p class="muted">Tools such as Context7 look up documentation when the assistant asks a question. That is a different job, and the two work well together.</p>
    <div class="table-wrap">
      <table>
        <thead><tr><th scope="col"></th><th scope="col">Documentation search (Context7)</th><th scope="col">R Best Practices MCP</th></tr></thead>
        <tbody>
          <tr><th scope="row">Job</th><td>Look up documentation</td><td>Check a project, explain, create</td></tr>
          <tr><th scope="row">Input</th><td>A question</td><td>The files of your project</td></tr>
          <tr><th scope="row">Output</th><td>Documentation snippets</td><td>Findings with file, line, severity</td></tr>
          <tr><th scope="row">Finds problems nobody asked about</th><td>No</td><td>Yes</td></tr>
          <tr><th scope="row">Scope</th><td>Thousands of libraries</td><td>R only, curated</td></tr>
        </tbody>
      </table>
    </div>

    <h3 class="section">How it differs from other R MCP servers</h3>
    <p class="muted">Projects such as mcptools, btw, ClaudeR, MCPR, rstudiomcp and rstudio-mcp-server connect an assistant to a live R session so it can run code. They need R installed. This server does not run code; it tells the assistant what good looks like. Use both: one to run, one to review.</p>
  </section>

  <section class="panel" id="panel-practices" role="tabpanel" aria-labelledby="tab-practices" tabindex="0" hidden>
    <h2 class="sr-only">Practices</h2>
    <form class="filters" id="filters" role="search" aria-label="Filter practices">
      <label class="field grow">
        <span>Search</span>
        <input type="search" id="f-query" placeholder="Title, id, description or tag" autocomplete="off">
      </label>
      <label class="field">
        <span>Project type</span>
        <select id="f-workflow"><option value="">All</option></select>
      </label>
      <label class="field">
        <span>Severity</span>
        <select id="f-severity">
          <option value="">All</option>
          <option value="critical">Critical</option>
          <option value="important">Important</option>
          <option value="recommended">Recommended</option>
          <option value="info">Info</option>
        </select>
      </label>
      <label class="field">
        <span>Checked</span>
        <select id="f-enforcement">
          <option value="">All</option>
          <option value="automated">Automatically</option>
          <option value="guidance">Guidance only</option>
        </select>
      </label>
    </form>
    <p class="count" id="count" role="status" aria-live="polite"></p>
    <ul class="list" id="practice-list"></ul>
  </section>

  <section class="panel" id="panel-system" role="tabpanel" aria-labelledby="tab-system" tabindex="0" hidden>
    <h2 class="sr-only">System</h2>
    <div class="bar">
      <p class="muted" id="system-updated"></p>
      <button type="button" class="btn" id="system-refresh">Refresh</button>
    </div>
    <div id="system"></div>
  </section>

  <section class="panel" id="panel-setup" role="tabpanel" aria-labelledby="tab-setup" tabindex="0" hidden>
    <h2 class="sr-only">Setup</h2>
    <div class="bar">
      <div class="segmented" role="group" aria-label="How to connect">
        <button type="button" class="seg" id="mode-remote" aria-pressed="true">Hosted (URL)</button>
        <button type="button" class="seg" id="mode-local" aria-pressed="false">On my computer</button>
      </div>
    </div>
    <p class="muted" id="mode-hint"></p>
    <div id="setup"></div>
  </section>
</main>

<footer class="foot">
  <div class="wrap">
    <p>Free and open source, MIT licensed. <a href="https://github.com/alexseymer/r-best-practice-mcp" rel="noopener">Source code</a>.</p>
  </div>
</footer>

<script src="/app.js" defer></script>
</body>
</html>
`;
