const TITLE = 'R Best Practices MCP: check R projects against best practices';
const DESCRIPTION =
  'A free MCP server that lets your AI assistant check R projects (analysis, package, Shiny, Quarto) against sourced best practices, explain each one and create a standard project. No R needed on the server.';

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/**
 * Tags for link previews (Open Graph for Teams, WhatsApp, Slack, LinkedIn; Twitter card). The image and the address
 * must be absolute, so they appear only when the public address of the server is known.
 */
export function socialTags(publicUrl?: string): string {
  const tags: Array<[string, string, string]> = [
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', 'R Best Practices MCP'],
    ['property', 'og:title', TITLE],
    ['property', 'og:description', DESCRIPTION],
  ];
  if (publicUrl) {
    tags.push(
      ['property', 'og:url', publicUrl + '/'],
      ['property', 'og:image', publicUrl + '/og.png'],
      ['property', 'og:image:type', 'image/png'],
      ['property', 'og:image:width', '1200'],
      ['property', 'og:image:height', '630'],
      ['property', 'og:image:alt', 'Code that runs is only the start: a wall of hexagons, one for each R best practice.'],
      ['name', 'twitter:card', 'summary_large_image'],
      ['name', 'twitter:title', TITLE],
      ['name', 'twitter:description', DESCRIPTION],
      ['name', 'twitter:image', publicUrl + '/og.png'],
    );
  } else {
    tags.push(['name', 'twitter:card', 'summary']);
  }
  return tags.map(([key, name, value]) => `<meta ${key}="${name}" content="${escapeAttribute(value)}">`).join('\n');
}

/** The page shell. Scripts and styles are separate files, so the Content-Security-Policy can stay at 'self'. */
export const INDEX_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>R Best Practices MCP: check R projects against best practices</title>
<meta name="description" content="A free MCP server that lets your AI assistant check R projects (analysis, package, Shiny, Quarto) against sourced best practices, explain each one and create a standard project. No R needed on the server.">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#2233c4">
<!--social-->
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/app.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>

<header class="top">
  <div class="wrap top-row">
    <a class="brand" href="#overview"><span class="brand-hex" aria-hidden="true">R</span><span class="brand-name">Best Practices MCP</span></a>
    <div class="tabs" role="tablist" aria-label="Sections">
      <button class="tab" role="tab" id="tab-overview" aria-controls="panel-overview" aria-selected="true" data-tab="overview">Overview</button>
      <button class="tab" role="tab" id="tab-practices" aria-controls="panel-practices" aria-selected="false" tabindex="-1" data-tab="practices">Practices</button>
      <button class="tab" role="tab" id="tab-system" aria-controls="panel-system" aria-selected="false" tabindex="-1" data-tab="system">System</button>
      <button class="tab" role="tab" id="tab-setup" aria-controls="panel-setup" aria-selected="false" tabindex="-1" data-tab="setup">Setup</button>
    </div>
  </div>
</header>

<main id="main" tabindex="-1">
  <noscript><p class="notice wrap">This page needs JavaScript to show the practices, the system status and the setup instructions. The MCP server itself does not need it.</p></noscript>

  <section class="panel" id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" tabindex="0">
    <h2 class="sr-only">Overview</h2>

    <div class="hero">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <h1><span>Code</span> <span>that runs</span> <span>is only</span> <span>the start.</span></h1>
          <p class="lead">A free MCP server that shows your AI assistant what a well-built R project looks like. It checks your files, explains each finding with sources and creates standard projects. It never runs R.</p>
          <p class="cta">
            <a class="btn primary" href="#setup">Connect in two minutes</a>
            <a class="btn ghost" href="#practices">Browse the practices</a>
          </p>
        </div>
        <div class="hive">
          <div class="wall" id="wall" role="group" aria-label="All practices as hexagons. Use the arrow keys to move between them."></div>
          <div class="readout">
            <p class="readout-title" id="readout-title">Each hexagon is one practice.</p>
            <p class="readout-meta"><span id="readout-meta">Point at one to read it, select it to open it.</span> <a id="readout-link" href="#practices" hidden>Open this practice</a></p>
          </div>
          <ul class="legend" aria-label="Colours">
            <li class="sev-critical">critical</li>
            <li class="sev-important">important</li>
            <li class="sev-recommended">recommended</li>
            <li class="sev-info">info</li>
            <li class="hollow">guidance only</li>
          </ul>
          <div class="groups" id="groups" role="group" aria-label="Highlight a group of practices"></div>
        </div>
      </div>
    </div>

    <div class="band demo">
      <div class="wrap">
        <h2>Four things this small app gets wrong</h2>
        <p class="intro">It starts and it works. This is what <code>check_files</code> reports about it. Select a finding to see the line.</p>
        <div class="demo-grid">
          <figure class="editor">
            <figcaption>app.R</figcaption>
            <ol class="code">
              <li data-line="1"><code>library(shiny)</code></li>
              <li data-line="2"><code>ui &lt;- fluidPage(</code></li>
              <li data-line="3"><code>  textInput("q", "Query"), tableOutput("t"))</code></li>
              <li data-line="4"><code>api_key &lt;- "abc123-not-a-real-key"</code></li>
              <li data-line="5"><code>server &lt;- function(input, output) {</code></li>
              <li data-line="6"><code>  output$t &lt;- renderTable({</code></li>
              <li data-line="7"><code>    eval(parse(text = input$q)) })</code></li>
              <li data-line="8"><code>}</code></li>
              <li data-line="9"><code>shinyApp(ui, server)</code></li>
            </ol>
          </figure>
          <ul class="findings">
            <li><button type="button" class="finding" data-lines="7" aria-pressed="true"><strong>Consider not evaluating user input</strong><span>parse() is given a value from input$</span><small>app.R line 7, security, recommended</small></button></li>
            <li><button type="button" class="finding" data-lines="4" aria-pressed="false"><strong>Consider reading api_key from the environment</strong><span>The app source sets it to a string literal.</span><small>app.R line 4, security, recommended</small></button></li>
            <li><button type="button" class="finding" data-lines="3,7" aria-pressed="false"><strong>Consider validating user inputs</strong><span>The app reads input values but never uses req() or validate().</span><small>app.R, structure, recommended</small></button></li>
            <li><button type="button" class="finding" data-lines="" aria-pressed="false"><strong>Add README.md</strong><span>The app has no documentation.</span><small>project, documentation, recommended</small></button></li>
          </ul>
        </div>
      </div>
    </div>

    <div class="band does">
      <div class="wrap">
        <h2>What your assistant gets</h2>

        <div class="do">
          <div><h3>Check</h3><p>Point your assistant at a project. It reports findings with file, line, severity and a suggested fix.</p></div>
          <div class="sheet">
            <p class="sheet-name">analysis.R, line 1</p>
            <p class="hit sev-recommended">Consider project-relative paths: analysis.R uses setwd()</p>
            <p class="fix">Remove setwd(); it changes global state and breaks on other machines</p>
          </div>
        </div>

        <div class="do">
          <div><h3>Explain</h3><p>Every one of the <span data-count="total">many</span> practices has a reason, a bad and a good example, and links to its sources.</p></div>
          <div class="sheet">
            <p class="sheet-name">Avoid setwd() and hard-coded absolute paths</p>
            <div class="diff">
              <p class="bad"><span>Bad</span><code>setwd("/Users/me/project")</code></p>
              <p class="good"><span>Good</span><code>read.csv(here::here("data", "raw.csv"))</code></p>
            </div>
          </div>
        </div>

        <div class="do">
          <div><h3>Create</h3><p>Start a package, Shiny app, Quarto, R Markdown or analysis project that already passes the checks.</p></div>
          <div class="sheet">
            <p class="sheet-name">A new package</p>
            <ul class="files">
              <li>DESCRIPTION</li><li>NAMESPACE</li><li>R/hello.R</li><li>README.md</li><li>NEWS.md</li><li>LICENSE</li><li>LICENSE.md</li><li>.Rbuildignore</li><li>tests/testthat.R</li><li>tests/testthat/test-hello.R</li><li>man/.gitkeep</li><li>.github/workflows/R-CMD-check.yaml</li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <div class="band how">
      <div class="wrap">
        <h2>How it works</h2>
        <ol class="steps">
          <li><h3>Connect</h3><p>Add the hosted URL to your assistant, or run the server on your computer. See <a href="#setup">Setup</a>.</p></li>
          <li><h3>Ask</h3><p>Say something like &ldquo;check this project against R best practices&rdquo;.</p></li>
          <li><h3>Fix</h3><p>Work through what it finds. Each finding says why it matters and links to the practice.</p></li>
        </ol>
      </div>
    </div>

    <div class="band">
      <div class="wrap">
        <h2>What makes it different</h2>
        <dl class="usp">
          <div><dt>Rules, not execution</dt><dd>It checks the files of a project statically. It needs no R, so it works anywhere, including the hosted URL.</dd></div>
          <div><dt>Sourced</dt><dd>Each practice cites the tidyverse style guide, R Packages, Mastering Shiny, the Quarto documentation or similar. Where sources disagree, the practice says so.</dd></div>
          <div><dt>Honest about uncertainty</dt><dd><span data-count="automated">Many</span> practices are checked automatically. Heuristics are capped at &ldquo;recommended&rdquo; and worded &ldquo;Consider ...&rdquo;. The rest is guidance only.</dd></div>
          <div><dt>Wide enough for real projects</dt><dd><span data-count="groups">Several</span> groups of practices, from packages, Shiny and Quarto to renv, targets and plumber.</dd></div>
          <div><dt>Safe to host</dt><dd>In hosted mode it only checks the files you send. It never reads its own disk and never logs argument values.</dd></div>
          <div><dt>Free and small</dt><dd>Three tools, MIT licensed, no account.</dd></div>
        </dl>
      </div>
    </div>

    <div class="band compare">
      <div class="wrap">
        <h2>Why not just use documentation search?</h2>
        <p class="intro">Tools such as Context7 look up documentation when the assistant asks a question. That is a different job, and the two work well together.</p>
    <div class="table-wrap">
      <table>
        <thead><tr><th scope="col"></th><th scope="col">Documentation search (Context7)</th><th scope="col">R Best Practices MCP</th></tr></thead>
        <tbody>
          <tr><th scope="row">Job</th><td data-label="Documentation search">Look up documentation</td><td data-label="This server">Check a project, explain, create</td></tr>
          <tr><th scope="row">Input</th><td data-label="Documentation search">A question</td><td data-label="This server">The files of your project</td></tr>
          <tr><th scope="row">Output</th><td data-label="Documentation search">Documentation snippets</td><td data-label="This server">Findings with file, line, severity</td></tr>
          <tr><th scope="row">Finds problems nobody asked about</th><td data-label="Documentation search">No</td><td data-label="This server">Yes</td></tr>
          <tr><th scope="row">Scope</th><td data-label="Documentation search">Thousands of libraries</td><td data-label="This server">R only, curated</td></tr>
        </tbody>
      </table>
    </div>

        <h3>How it differs from other R MCP servers</h3>
        <p class="intro">Projects such as mcptools, btw, ClaudeR, MCPR, rstudiomcp and rstudio-mcp-server connect an assistant to a live R session so it can run code. They need R installed. This server does not run code; it tells the assistant what good looks like. Use both: one to run, one to review.</p>
      </div>
    </div>

    <div class="closer">
      <div class="wrap">
        <h2>Give your assistant the URL.</h2>
        <div id="hero-url"></div>
        <p><a href="#setup">Instructions for Claude Code, Claude Desktop, Cursor and VS Code</a></p>
      </div>
    </div>
  </section>

  <section class="panel page wrap" id="panel-practices" role="tabpanel" aria-labelledby="tab-practices" tabindex="0" hidden>
    <h2 class="page-title">Practices</h2>
    <p class="intro">What the checker knows, with reasons, examples and sources.</p>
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

  <section class="panel page wrap" id="panel-system" role="tabpanel" aria-labelledby="tab-system" tabindex="0" hidden>
    <h2 class="page-title">System</h2>
    <p class="intro">Live status of this hosted server.</p>
    <div class="bar">
      <p class="muted" id="system-updated"></p>
      <button type="button" class="btn" id="system-refresh">Refresh</button>
    </div>
    <div id="system"></div>
  </section>

  <section class="panel page wrap" id="panel-setup" role="tabpanel" aria-labelledby="tab-setup" tabindex="0" hidden>
    <h2 class="page-title">Setup</h2>
    <p class="intro">Connect your assistant.</p>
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
