#!/usr/bin/env node
// Renders docs/structure/structure.txt into the appendix tree of docs/INFRASTRUCTURE.md, after checking it.
// Usage: node docs/structure/render.mjs
//
// structure.txt format
//   - two spaces per level; folders end with "/"
//   - "name # comment" adds a note
//   - "x.ts +spec" stands for two files: x.ts and x.spec.ts
//   - in website routes, "# @feature Page" names the feature and page the route renders
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, 'structure.txt');
const DOC = join(HERE, '..', 'INFRASTRUCTURE.md');

const lines = readFileSync(SRC, 'utf8').split(/\r?\n/).filter((l) => l.trim());
const errors = [];
const nodes = [];
const files = [];
const stack = [];
let prevDepth = -1;
let prevIsDir = true;
lines.forEach((raw, i) => {
  const indent = raw.match(/^ */)[0].length;
  if (indent % 2) errors.push(`line ${i + 1}: odd indentation`);
  const depth = indent / 2;
  if (depth > prevDepth + 1) errors.push(`line ${i + 1}: skips a level`);
  if (depth > prevDepth && !prevIsDir && prevDepth >= 0) errors.push(`line ${i + 1}: placed under a file`);
  const text = raw.trim();
  const cut = text.indexOf(' # ');
  let name = (cut > -1 ? text.slice(0, cut) : text).trim();
  let comment = cut > -1 ? text.slice(cut + 3).trim() : '';
  const marker = comment.match(/^@([a-z-]+)\s*(.*)$/);
  if (marker) comment = `← ${marker[1]}${marker[2] ? `: ${marker[2]}` : ''}`;
  const spec = /\s\+spec$/.test(name);
  name = name.replace(/\s\+spec$/, '').replace(/$/, spec ? ' +spec' : '');
  const bare = name.replace(/ \+spec$/, '');
  stack.length = depth;
  const path = stack.join('') + bare;
  const isDir = bare.endsWith('/');
  if (isDir) stack[depth] = bare;
  else {
    files.push(path);
    if (spec) files.push(path.replace(/\.(tsx?)$/, '.spec.$1'));
  }
  nodes.push({ depth, name, comment });
  prevDepth = depth;
  prevIsDir = isDir;
});
const dups = files.filter((f, i) => files.indexOf(f) !== i);
if (dups.length) errors.push(`duplicate paths: ${[...new Set(dups)].slice(0, 5).join(', ')}`);
if (errors.length) {
  console.error(`structure.txt has ${errors.length} problem(s):\n  ${errors.slice(0, 20).join('\n  ')}`);
  process.exit(1);
}

const last = nodes.map((n, i) => {
  for (let j = i + 1; j < nodes.length; j++) {
    if (nodes[j].depth < n.depth) return true;
    if (nodes[j].depth === n.depth) return false;
  }
  return true;
});
const out = ['tourpass/'];
const lastStack = [];
nodes.forEach((n, i) => {
  lastStack.length = n.depth;
  let line = lastStack.map((x) => (x ? '   ' : '│  ')).join('') + (last[i] ? '└─ ' : '├─ ') + n.name;
  lastStack.push(last[i]);
  if (n.comment) line = `${line.length < 62 ? line.padEnd(62) : `${line} `} # ${n.comment}`;
  out.push(line);
});

let doc = readFileSync(DOC, 'utf8');
// The file is checked out with CRLF on Windows; work in LF and write back in the style it had.
const crlf = doc.includes('\r\n');
if (crlf) doc = doc.replace(/\r\n/g, '\n');
const start = doc.indexOf('```text\ntourpass/');
if (start < 0) { console.error('INFRASTRUCTURE.md has no appendix tree to replace'); process.exit(1); }
const end = doc.indexOf('```\n', start + 10) + 4;
doc = `${doc.slice(0, start)}\`\`\`text\n${out.join('\n')}\n\`\`\`\n${doc.slice(end)}`;
doc = doc.replace(/\*\*[\d,]+ files\*\* in total/, `**${files.length.toLocaleString('en-US')} files** in total`);
writeFileSync(DOC, crlf ? doc.replace(/\n/g, '\r\n') : doc);
const folders = nodes.filter((n) => n.name.endsWith('/')).length;
console.log(`structure.txt OK: ${files.length} files, ${folders} folders; appendix of docs/INFRASTRUCTURE.md updated.`);
