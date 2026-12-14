/**
 * Styles of the page. Light and dark follow the system setting. The accents come from the default palette of
 * base R graphics, the hexagons from the stickers of R packages.
 */
export const APP_CSS = String.raw`@font-face { font-family: Display; src: url(/fonts/display.woff2) format("woff2"); font-weight: 100 900; font-stretch: 50% 150%; font-display: swap; }
@font-face { font-family: Text; src: url(/fonts/text.woff2) format("woff2"); font-weight: 400 800; font-display: swap; }

:root {
  --cobalt: #2233c4;
  --cobalt-deep: #18248f;
  --rose: #df536b;
  --gold: #f5c710;
  --azure: #2297e6;
  --cyan: #28e2e5;
  --green: #61d04f;
  --bg: #eef0fb;
  --surface: #ffffff;
  --text: #121238;
  --muted: #4b4d75;
  --line: #cdd1ee;
  --link: #2233c4;
  --code-bg: #e4e7f8;
  --night: #121238;
  --display: Display, "Arial Black", system-ui, sans-serif;
  --font: Text, system-ui, sans-serif;
  --hex: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  color-scheme: light dark;
}

@media (prefers-color-scheme: dark) {
  :root {
    --cobalt: #1d2aa8;
    --bg: #0d0e29;
    --surface: #181a42;
    --text: #eef0ff;
    --muted: #adb0da;
    --line: #2d3066;
    --link: #8fc4ff;
    --code-bg: #20234f;
    --night: #07081c;
  }
}

* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--bg); color: var(--text); font: 400 17px/1.6 var(--font); }
[hidden] { display: none !important; }
a { color: var(--link); text-underline-offset: 3px; }
:focus-visible { outline: 3px solid var(--link); outline-offset: 3px; }
.top :focus-visible, .hero :focus-visible, .closer :focus-visible, .demo :focus-visible { outline-color: var(--gold); }
main:focus { outline: none; }
code, pre { font-family: var(--font); font-variation-settings: "MONO" 1; font-size: 0.875em; }

.wrap { width: 100%; max-width: 1180px; margin: 0 auto; padding-left: 24px; padding-right: 24px; }
.sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.skip { position: absolute; left: 8px; top: -60px; z-index: 20; background: var(--gold); color: #121238; padding: 8px 14px; font-weight: 700; }
.skip:focus { top: 8px; }

h1, h2 { font-family: var(--display); font-weight: 800; font-stretch: 125%; line-height: 1.02; letter-spacing: -0.01em; text-wrap: balance; }
h2 { margin: 0 0 16px; font-size: clamp(1.75rem, 3.6vw, 2.75rem); }
.intro { margin: 0 0 28px; max-width: 66ch; color: var(--muted); }

/* ---------- top bar ---------- */
.top { position: sticky; top: 0; z-index: 10; background: var(--cobalt); color: #fff; }
.top-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 64px; }
.brand { display: flex; align-items: center; gap: 10px; color: #fff; text-decoration: none; font-weight: 700; white-space: nowrap; }
.brand-hex { display: grid; place-items: center; width: 32px; height: 37px; clip-path: var(--hex); background: #fff; color: var(--cobalt); font-family: var(--display); font-weight: 900; font-size: 1.125rem; }
.tabs { display: flex; gap: 2px; overflow-x: auto; padding: 4px; }
.tab { appearance: none; border: 0; border-radius: 999px; background: none; color: #fff; font: 600 0.9375rem var(--font); padding: 8px 16px; min-height: 40px; cursor: pointer; white-space: nowrap; }
.tab:hover { background: rgba(255,255,255,.14); }
.tab[aria-selected="true"] { background: #fff; color: #18248f; }

/* ---------- hero ---------- */
.hero { background: var(--cobalt); color: #fff; padding: 40px 0 64px; }
.hero-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.02fr); gap: 56px; align-items: center; }
h1 { margin: 0 0 24px; font-size: clamp(2.5rem, 5.6vw, 4.75rem); line-height: 0.96; font-weight: 850; animation: stretch 1.1s cubic-bezier(.2,.8,.2,1) both; }
h1 span { display: block; }
@keyframes stretch { from { font-stretch: 60%; } to { font-stretch: 118%; } }
h1 { font-stretch: 118%; }
.lead { margin: 0 0 28px; max-width: 48ch; font-size: 1.125rem; color: #dfe3ff; }
.cta { display: flex; flex-wrap: wrap; gap: 12px; margin: 0; }

.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 40px; padding: 8px 18px; border: 2px solid var(--text); border-radius: 999px; background: none; color: var(--text); font: 700 0.9375rem var(--font); text-decoration: none; cursor: pointer; }
.btn:hover { background: var(--text); color: var(--bg); }
.cta .btn { min-height: 52px; padding: 12px 26px; font-size: 1rem; }
.cta .primary { background: var(--gold); border-color: var(--gold); color: #121238; }
.cta .primary:hover { background: #fff; border-color: #fff; }
.cta .ghost { border-color: #fff; color: #fff; }
.cta .ghost:hover { background: #fff; color: #18248f; }

.sev-critical { --sev: var(--rose); }
.sev-important { --sev: var(--gold); }
.sev-recommended { --sev: var(--azure); }
.sev-info { --sev: #9e9e9e; }
.hero .sev-critical { --sev: #ff7189; }
.hero .sev-recommended { --sev: var(--cyan); }
.hero .sev-info { --sev: #c3c8f5; }

.wall { position: relative; width: 100%; aspect-ratio: 13 / 9; }
.hex { position: absolute; aspect-ratio: 0.866; padding: 0; border: 0; background: none; cursor: pointer; clip-path: var(--hex); --near: 0;
  transform: translateY(calc(var(--near) * -7px)) scale(calc(1 + var(--near) * .16)); transition: transform .18s ease-out, opacity .25s; animation: drop .5s cubic-bezier(.2,.9,.3,1.3) backwards; }
.hex::before { content: ""; position: absolute; inset: 7%; clip-path: var(--hex); background: var(--sev); }
.hex.hollow::after { content: ""; position: absolute; inset: 27%; clip-path: var(--hex); background: var(--cobalt); }
.hex.is-active { z-index: 2; transform: scale(1.35); }
.hex.is-active::before { inset: 0; background: #fff; }
.hex.is-active:focus-visible::before { background: #fff; inset: 0; }
.hex.is-active::after { content: ""; position: absolute; inset: 18%; clip-path: var(--hex); background: var(--sev); }
.hex.is-dim { opacity: .16; }
@keyframes drop { from { opacity: 0; translate: 0 -28px; } }

.readout { min-height: 88px; margin-top: 18px; }
.readout p { margin: 0; }
.readout-title { font-weight: 700; font-size: 1.125rem; line-height: 1.35; }
.readout-meta { color: #dfe3ff; font-size: 0.9375rem; }
.readout a { color: #fff; font-weight: 700; }
.legend { display: flex; flex-wrap: wrap; gap: 4px 18px; margin: 8px 0 14px; padding: 0; list-style: none; font-size: 0.8125rem; color: #dfe3ff; }
.legend li { display: flex; align-items: center; gap: 6px; }
.legend li::before { content: ""; width: 12px; height: 14px; clip-path: var(--hex); background: var(--sev, #fff); }
.legend li.hollow::before { clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%, 50% 0, 50% 28%, 22% 38%, 22% 62%, 50% 72%, 78% 62%, 78% 38%, 50% 28%); }
.groups { display: flex; flex-wrap: wrap; gap: 6px; }
.group { display: inline-flex; gap: 8px; align-items: center; min-height: 32px; padding: 3px 12px; border: 1px solid rgba(255,255,255,.45); border-radius: 999px; background: none; color: #fff; font: 500 0.8125rem var(--font); cursor: pointer; }
.group span { color: #c3c8f5; }
.group:hover { border-color: #fff; }
.group[aria-pressed="true"] { background: #fff; border-color: #fff; color: #18248f; }
.group[aria-pressed="true"] span { color: #18248f; }

/* ---------- overview sections ---------- */
.band { padding: 88px 0 0; }
.demo { margin-top: 0; padding: 80px 0; background: var(--night); color: #eef0ff; }
.demo .intro { color: #b9bce6; }
.demo-grid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.editor { position: sticky; top: 88px; margin: 0; border: 1px solid #34376f; border-radius: 18px; overflow: hidden; background: #1a1c4a; }
.editor figcaption { padding: 10px 20px; border-bottom: 1px solid #34376f; font-weight: 700; font-variation-settings: "MONO" 1; font-size: 0.875rem; }
.code { margin: 0; padding: 14px 0; list-style: none; overflow-x: auto; }
.code li { display: flex; padding: 3px 20px 3px 0; white-space: pre; border-left: 4px solid transparent; }
.code li::before { content: attr(data-line); flex: 0 0 40px; text-align: right; padding-right: 16px; color: #8387c0; font-size: 0.8125rem; }
.code li.is-hit { background: rgba(245,199,16,.18); border-left-color: var(--gold); }
.findings { margin: 0; padding: 0; list-style: none; display: grid; gap: 8px; }
.finding { display: grid; gap: 2px; width: 100%; text-align: left; padding: 14px 18px; border: 1px solid #34376f; border-radius: 14px; background: none; color: inherit; font: inherit; cursor: pointer; }
.finding span { color: #d3d6f7; font-size: 0.9375rem; }
.finding small { color: #9a9ed2; font-size: 0.8125rem; }
.finding:hover { border-color: #8387c0; }
.finding[aria-pressed="true"] { background: #fff; border-color: #fff; color: #121238; }
.finding[aria-pressed="true"] span { color: #121238; }
.finding[aria-pressed="true"] small { color: #4b4d75; }

.do { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 48px; align-items: center; padding: 28px 0; }
.do + .do { border-top: 1px solid var(--line); }
.do h3 { margin: 0 0 6px; font-size: 1.5rem; line-height: 1.3; }
.do > div:first-child > p { margin: 0; max-width: 40ch; color: var(--muted); }
.sheet { background: var(--surface); border-radius: 16px; padding: 20px 24px; }
.sheet p { margin: 0; }
.sheet .sheet-name { margin-bottom: 12px; font-size: 0.8125rem; color: var(--muted); }
.hit { position: relative; padding-left: 28px; font-weight: 700; line-height: 1.45; }
.hit::before { content: ""; position: absolute; left: 0; top: 3px; width: 15px; height: 17px; clip-path: var(--hex); background: var(--sev); }
.sheet .fix { margin-top: 6px; padding-left: 28px; color: var(--muted); font-size: 0.9375rem; }
.diff { display: grid; gap: 6px; }
.diff p { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; padding: 10px 14px; border-radius: 10px; background: var(--code-bg); }
.diff span { flex: 0 0 40px; font-size: 0.8125rem; font-weight: 800; }
.diff code { min-width: 0; overflow-wrap: anywhere; }
.diff .bad { box-shadow: inset 4px 0 var(--rose); }
.diff .good { box-shadow: inset 4px 0 var(--green); }
.files { columns: 2; column-gap: 24px; margin: 0; padding: 0; list-style: none; font-variation-settings: "MONO" 1; font-size: 0.8125rem; }
.files li { overflow-wrap: anywhere; padding: 2px 0; }

.steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px; margin: 32px 0 0; padding: 0; list-style: none; counter-reset: step; }
.steps li { position: relative; counter-increment: step; padding-top: 60px; }
.steps li::before { content: counter(step); position: absolute; top: 0; left: 0; z-index: 1; display: grid; place-items: center; width: 38px; height: 44px; clip-path: var(--hex); background: var(--cobalt); color: #fff; font-weight: 800; }
.steps li:not(:last-child)::after { content: ""; position: absolute; top: 21px; left: 46px; right: -24px; height: 2px; background: var(--line); }
.steps h3 { margin: 0 0 4px; font-size: 1.25rem; }
.steps p { margin: 0; max-width: 34ch; color: var(--muted); }

.usp { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 56px; margin: 28px 0 0; }
.usp div { padding: 20px 0; border-top: 1px solid var(--line); }
.usp dt { font-weight: 800; font-size: 1.1875rem; }
.usp dd { margin: 6px 0 0; color: var(--muted); max-width: 52ch; }

.table-wrap { margin: 0 0 48px; border-radius: 18px; overflow: hidden; background: var(--surface); }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; padding: 14px 20px; border-bottom: 1px solid var(--line); vertical-align: top; }
tbody tr:last-child > * { border-bottom: 0; }
thead th { font-size: 0.9375rem; }
tbody th { font-weight: 700; }
tr > :last-child { background: var(--cobalt); color: #fff; font-weight: 600; }
.compare { padding-bottom: 88px; }
.compare h3 { margin: 0 0 8px; font-size: 1.25rem; }
.compare .intro:last-child { margin: 0; }

.closer { background: var(--gold); color: #121238; padding: 72px 0; }
.closer h2 { margin-bottom: 24px; }
.closer a { color: #121238; font-weight: 700; }
.closer .codebox { max-width: 720px; margin: 0 0 18px; }
.closer pre { background: #121238; color: #fff; border-color: #121238; font-size: 1.0625rem; }
.closer .copy { border-color: #fff; color: #fff; }
.closer .copy:hover { background: #fff; color: #121238; }

/* ---------- inner pages ---------- */
.page { padding-top: 48px; padding-bottom: 72px; min-height: 75vh; max-width: 980px; }
.panel:focus-visible { outline-offset: -3px; }
.page-title { margin-bottom: 8px; font-size: clamp(2.5rem, 6vw, 4rem); }
.notice { padding: 16px 20px; background: var(--code-bg); border-radius: 14px; list-style: none; }
.muted { color: var(--muted); margin: 0; }

.filters { position: sticky; top: 64px; z-index: 5; display: flex; flex-wrap: wrap; gap: 12px; padding: 12px 0; background: var(--bg); }
.field { display: flex; flex-direction: column; gap: 4px; font-size: 0.8125rem; font-weight: 600; color: var(--muted); }
.field.grow { flex: 1 1 240px; }
input[type="search"], select { font: 400 1rem var(--font); color: var(--text); background: var(--surface); border: 2px solid var(--line); border-radius: 999px; padding: 8px 16px; min-height: 46px; }
input[type="search"] { width: 100%; }
.count { margin: 4px 0; color: var(--muted); font-size: 0.875rem; }

.list { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.list-group h3 { margin: 32px 0 6px; font-family: var(--display); font-stretch: 130%; font-weight: 800; font-size: 1.5rem; }
.item { background: var(--surface); border-radius: 14px; scroll-margin-top: 180px; }
.item-head { position: relative; display: block; width: 100%; text-align: left; font: inherit; color: inherit; background: none; border: 0; padding: 14px 48px 14px 58px; cursor: pointer; border-radius: 14px; }
.item-head::before { content: ""; position: absolute; left: 20px; top: 19px; width: 22px; height: 25px; clip-path: var(--hex); background: var(--sev); transition: transform .35s cubic-bezier(.2,.9,.3,1.3); }
.item.is-guidance .item-head::before { clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%, 50% 0, 50% 24%, 22% 37%, 22% 63%, 50% 76%, 78% 63%, 78% 37%, 50% 24%); }
.item-head::after { content: "+"; position: absolute; right: 20px; top: 18px; font-size: 1.375rem; line-height: 1; color: var(--muted); }
.item-head[aria-expanded="true"]::after { content: "\2212"; }
.item-head:hover { background: var(--code-bg); }
.item-head:hover::before, .item-head[aria-expanded="true"]::before { transform: rotate(60deg) scale(1.12); }
.item-title { display: block; font-weight: 700; line-height: 1.4; }
.item-meta { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: center; margin-top: 3px; font-size: 0.8125rem; color: var(--muted); }
.item-id { font-variation-settings: "MONO" 1; overflow-wrap: anywhere; }
.item-severity { font-weight: 700; }
.item-body { padding: 4px 24px 20px 58px; }
.item-body h3 { margin: 20px 0 6px; font-size: 0.9375rem; }
.item-body p { margin: 0 0 8px; max-width: 70ch; }
.item-body ul { margin: 0; padding-left: 20px; }
.item-body li { margin: 2px 0; overflow-wrap: anywhere; }
.permalink { margin-top: 14px !important; font-size: 0.875rem; }

.badge { display: inline-block; padding: 1px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; white-space: nowrap; }
.badge.chip { background: var(--code-bg); color: var(--text); }
.badge.ok { background: var(--green); color: #07260a; font-size: 1.125rem; padding: 4px 16px; }
.badge.bad { background: var(--rose); color: #121238; font-size: 1.125rem; padding: 4px 16px; }

pre { margin: 0; padding: 14px 18px; background: var(--code-bg); border: 1px solid var(--line); border-radius: 12px; white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 2; }
.codebox { position: relative; margin: 8px 0 16px; }
/* The button is 36px high and sits 8px from the top and the right edge. The first line of code gets the same 36px row,
   so the button and a one-line command share one centre whatever the font size of the box is. */
.codebox .copy { position: absolute; top: 8px; right: 8px; min-height: 36px; padding: 4px 14px; font-size: 0.8125rem; }
.codebox pre { padding: 7px 110px 7px 18px; }
.codebox code { display: flex; align-items: center; min-height: 36px; }

.bar { display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.segmented { display: inline-flex; flex-wrap: wrap; gap: 4px; padding: 4px; border-radius: 999px; background: var(--surface); }
.seg { font: 700 0.9375rem var(--font); background: none; border: 0; border-radius: 999px; padding: 10px 20px; cursor: pointer; color: var(--muted); }
.seg[aria-pressed="true"] { background: var(--cobalt); color: #fff; }
#mode-hint { margin-bottom: 20px; max-width: 70ch; }

.cards { display: grid; gap: 10px; grid-template-columns: repeat(6, minmax(0, 1fr)); }
.card { grid-column: span 2; background: var(--surface); border-radius: 18px; padding: 20px 22px; }
.card:first-child { background: var(--cobalt); color: #fff; }
.card:first-child .small { color: #dfe3ff; }
.card h3 { margin: 0 0 8px; font-size: 0.875rem; }
.card .big { font-family: var(--display); font-stretch: 120%; font-size: 1.875rem; font-weight: 800; line-height: 1.2; overflow-wrap: anywhere; }
.card .small { margin: 6px 0 0; color: var(--muted); font-size: 0.875rem; overflow-wrap: anywhere; }
.card.wide { grid-column: 1 / -1; }
.bars { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; font-size: 0.875rem; }
.bars li { display: grid; grid-template-columns: 92px minmax(0, 1fr) 28px; gap: 12px; align-items: center; }
.bars .track { display: block; height: 14px; }
.bars i { display: block; height: 100%; background: var(--azure); border-radius: 0 999px 999px 0; }
.bars b { text-align: right; }
.tool-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 12px; }
.tool-list li { display: grid; gap: 2px; }
.tool-list code { font-weight: 800; }

.client { background: var(--surface); border-radius: 18px; margin-bottom: 10px; }
.client > summary { position: relative; cursor: pointer; padding: 18px 24px; font-weight: 800; font-size: 1.125rem; list-style: none; border-radius: 18px; }
.client > summary::-webkit-details-marker { display: none; }
.client > summary::after { content: "+"; position: absolute; right: 24px; color: var(--muted); }
.client[open] > summary::after { content: "\2212"; }
.client-body { padding: 0 24px 14px; }
.client-body h3 { margin: 14px 0 0; font-size: 1rem; }
.client-body p { margin: 6px 0; max-width: 70ch; }
.warn { padding: 10px 14px; border-radius: 12px; background: var(--gold); color: #121238; }

.foot { background: var(--night); color: #b9bce6; padding: 28px 0 36px; font-size: 0.875rem; }
.foot p { margin: 0; }
.foot a { color: #fff; }

@media (max-width: 900px) {
  .hero-grid, .demo-grid, .do, .usp { grid-template-columns: minmax(0, 1fr); }
  .hero-grid { gap: 40px; }
  .do { gap: 14px; }
  .editor { position: static; }
  .card { grid-column: span 3; }
}

@media (max-width: 640px) {
  .wrap { padding-left: 16px; padding-right: 16px; }
  .top { position: static; }
  .top-row { flex-direction: column; align-items: flex-start; gap: 4px; padding-top: 12px; padding-bottom: 8px; }
  .tabs { margin-left: -4px; max-width: 100%; }
  .tab { padding: 8px 10px; }
  .filters { position: static; }
  .hero { padding-top: 24px; }
  h1 { font-size: clamp(2rem, 11vw, 3.25rem); font-stretch: 105%; animation: none; }
  .band { padding-top: 56px; }
  .demo { padding: 56px 0; }
  .compare { padding-bottom: 56px; }
  .code li { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 0.9375rem; }
  .code li::before { flex-basis: 32px; padding-right: 10px; }
  .files { columns: 1; }
  .steps { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .steps li { padding: 0 0 0 56px; }
  .steps li:not(:last-child)::after { top: 48px; bottom: -20px; left: 18px; right: auto; width: 2px; height: auto; }
  thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  table, tbody, tr, th, td { display: block; }
  tbody th { padding-bottom: 4px; border: 0; }
  td { border: 0; padding-top: 8px; padding-bottom: 8px; }
  td::before { content: attr(data-label) ": "; font-weight: 400; }
  tr { border-bottom: 1px solid var(--line); }
  .card { grid-column: 1 / -1; }
  .item-head { padding-left: 48px; padding-right: 40px; }
  .item-head::before { left: 16px; width: 20px; height: 23px; }
  .item-body { padding-left: 16px; padding-right: 16px; }
  .codebox pre { padding: 14px 18px 52px; }
  .codebox code { display: inline; min-height: 0; }
  .codebox .copy { top: auto; bottom: 8px; }
}

@media (prefers-reduced-motion: reduce) {
  * { scroll-behavior: auto !important; transition: none !important; animation: none !important; }
}
`;
