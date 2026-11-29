// Checks that every relative link in the specs resolves to a file, and every anchor to a heading.
import {readdirSync, readFileSync, existsSync, statSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';

const ROOT = '.workhorse/specs';
const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.md')) files.push(p);
  }
})(ROOT);

const slug = h => h.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
const anchors = new Map(files.map(f => [resolve(f), new Set(
  readFileSync(f, 'utf8').split('\n').filter(l => /^#{1,6} /.test(l)).map(l => slug(l.replace(/^#+ /, '')))
)]));

let bad = 0;
const ids = new Map();
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  const id = /^---\nid: (\S+)\n---/.exec(text);
  if (id) {
    if (ids.has(id[1])) { console.error(`${f}: id ${id[1]} also used by ${ids.get(id[1])}`); bad++; }
    ids.set(id[1], f);
  }
  const body = text.replace(/^---[\s\S]*?---\n/, '').replace(/```[\s\S]*?```/g, '');
  for (const m of body.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const link = m[1];
    if (/^[a-z]+:/i.test(link)) continue;
    const [path, anchor] = link.split('#');
    const target = path ? resolve(dirname(f), path) : resolve(f);
    if (!existsSync(target)) { console.error(`${f}: missing file ${link}`); bad++; continue; }
    if (anchor && !(anchors.get(target) || new Set()).has(anchor)) { console.error(`${f}: missing anchor ${link}`); bad++; }
  }
}
if (bad) process.exit(1);
console.log(`checked ${files.length} specs`);
