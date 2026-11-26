#!/usr/bin/env node
// Builds the single-page HTML view of every diagram (used for the claude.ai artifact page).
// Usage: node docs/diagrams/tools/build-page.mjs <output.html>
// Reads the diagrams from generate.mjs (buildAll) and the styles from page-template.html.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2];
if (!out) { console.error('Usage: node docs/diagrams/tools/build-page.mjs <output.html>'); process.exit(1); }

const { buildAll } = await import(pathToFileURL(join(HERE, 'generate.mjs')).href);
const all = buildAll();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const html = readFileSync(join(HERE, 'page-template.html'), 'utf8');
const head = html.slice(0, html.indexOf('<div class="page">'));
const sections = [
  ['context', 'Context diagram', 'The whole platform as one process (DFD level 0), with the people and external systems around it and the data on every flow.'],
  ['use-case', 'Use case diagrams', 'An overview, then one diagram per part of the product. Green ellipses are in the MVP, amber ones come after it. «include» always runs; «extend» runs only when its condition holds. The full catalogue with the staff access matrix is in docs/diagrams/USE-CASES.md.'],
  ['erd', 'ERD', 'An overview, one detailed diagram per group of modules, and every table in one diagram. A box with no fields belongs to another module. Every table also has createdAt and updatedAt; money is an integer in the smallest unit plus a currency.'],
  ['sequence', 'Sequence diagrams', 'Eleven flows covering the whole product. Names in brackets are the module inside the API; solid arrows are calls, dashed arrows are replies.'],
];
const tagOf = (r) => (r === 'MVP' ? '<span class="tag mvp">MVP</span>' : r === 'Post-MVP' ? '<span class="tag later">Post-MVP</span>' : `<span class="mod">${esc(r)}</span>`);
let body = `<div class="page">
  <div class="wrap">
    <header class="top">
      <span class="eyebrow">TourPass · Modular Monolith · ${all.length} diagrams</span>
      <h1>TourPass system diagrams</h1>
      <p class="lede prose">Context, use case, ERD and sequence diagrams for the whole product. Each one is generated from a single source into Mermaid, PlantUML and draw.io, so the three formats always match.</p>
    </header>
  </div>
  <nav class="bar" aria-label="Page sections"><div class="wrap">
${sections.map(([k, l]) => `    <a href="#${k}">${l} <span class="count">${all.filter((d) => d.kind === k).length}</span></a>`).join('\n')}
  </div></nav>
  <div class="wrap">\n`;
for (const [kind, label, intro] of sections) {
  const items = all.filter((d) => d.kind === kind);
  body += `    <section class="block" id="${kind}">
      <div class="section-head"><h2>${label}</h2><p class="prose">${esc(intro)}</p></div>
${items.length > 1 ? `      <nav class="chips" aria-label="${label}">${items.map((d) => `<a href="#${d.name}">${esc(d.title.replace(/^(Use cases|ERD|Sequence \d+): ?/, ''))}</a>`).join('')}</nav>\n` : ''}`;
  for (const d of items) {
    body += `      <figure class="diagram" id="${d.name}">
        <div class="fig-head"><h3>${esc(d.title)}</h3>${d.modules ? `<span class="mod">${esc(d.modules)}</span>` : ''}${tagOf(d.release)}</div>
        <div class="frame">
<pre class="mermaid">
${esc(d.mermaid)}
</pre>
        </div>
        <figcaption>${esc(d.summary)}</figcaption>
      </figure>\n`;
  }
  body += '    </section>\n';
}
body += `    <footer class="prose">Source: docs/diagrams/tools/model.mjs. Regenerate with <code>node docs/diagrams/tools/generate.mjs</code>; the Mermaid on this page is the same text as docs/diagrams/mermaid/.</footer>
  </div>
</div>\n`;
writeFileSync(out, head + body);
console.log(`Wrote ${out}: ${all.length} diagrams`);
