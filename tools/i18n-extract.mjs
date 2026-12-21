// Extract user-visible Arabic strings from the app into i18n/strings.json
// usage: node extract.mjs /path/to/repo
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { parse } from 'acorn';
import { ancestor } from 'acorn-walk';
const repo = process.argv[2];
const AR = /[؀-ۿ]/;
const arRatio = s => { const a = (s.match(/[؀-ۿ]/g) || []).length, l = (s.match(/[A-Za-zÄÖÜäöüß]/g) || []).length; return a / Math.max(1, a + l); };
const out = new Map(); // key -> {ar, kind, files:Set}
const add = (ar, kind, file) => { ar = ar.replace(/\s+/g, ' ').trim(); if (!ar || !AR.test(ar)) return; const k = kind + '|' + ar; if (!out.has(k)) out.set(k, { ar, kind, files: new Set() }); out.get(k).files.add(file); };
const files = ['core', 'app', 'skills', 'path', 'pronlab', 'graph', 'memory', 'learn', 'competency', 'bridge', 'stories', 'shared', 'live', 'highlight'].map(f => `js/${f}.js`).concat('pack/lang.js');
for (const f of files) {
  const src = readFileSync(`${repo}/${f}`, 'utf8');
  const ast = parse(src, { ecmaVersion: 'latest', sourceType: 'script' });
  ancestor(ast, {
    Literal(n, st, anc) {
      if (typeof n.value !== 'string' || !AR.test(n.value)) return;
      // inside a template that is a German prompt? skip
      if (anc.some(a => a.type === 'TemplateLiteral' && arRatio(a.quasis.map(q => q.value.cooked).join(' ')) < 0.25)) return;
      add(n.value, 'lit', f);
    },
    TemplateLiteral(n, st, anc) {
      const parts = n.quasis.map(q => q.value.cooked);
      const joined = parts.join(' ');
      if (!AR.test(joined)) return;
      if (arRatio(joined) < 0.25) return; // German prompt with a few Arabic words
      if (anc.slice(0, -1).some(a => a.type === 'TemplateLiteral' && arRatio(a.quasis.map(q => q.value.cooked).join(' ')) < 0.25)) return;
      if (n.expressions.length === 0) { add(parts[0], 'lit', f); return; }
      let t = ''; parts.forEach((p, i) => { t += p; if (i < n.expressions.length) t += `{${i}}`; });
      add(t, 'tpl', f);
    }
  });
}
// bridge-data: fields that are explanations (keep Arabic expressions themselves untranslated)
{
  const src = readFileSync(`${repo}/pack/bridge-data.js`, 'utf8');
  const window = { DT: {} }; new Function('window', src)(window);
  const { L, CATS } = window.DT.BRIDGE;
  for (const v of Object.values(CATS)) add(v, 'lit', 'pack/bridge-data.js');
  for (const it of L) {
    for (const k of ['lit', 'mean', 'ar', 'note']) if (it[k] && AR.test(it[k])) add(it[k], 'lit', 'pack/bridge-data.js');
    if (it.tl === 'de' && it.t && AR.test(it.t)) add(it.t, 'lit', 'pack/bridge-data.js');
  }
}
// index.html: text nodes and attributes
{
  const s = readFileSync(`${repo}/index.html`, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
  for (const m of s.matchAll(/>([^<>]*[؀-ۿ][^<>]*)</g)) add(m[1], 'lit', 'index.html');
  for (const m of s.matchAll(/(?:placeholder|aria-label|title|content)="([^"]*[؀-ۿ][^"]*)"/g)) add(m[1], 'lit', 'index.html');
  for (const m of s.matchAll(/<title>([^<]*)<\/title>/g)) add(m[1], 'lit', 'index.html');
}
// manifest
const list = [...out.values()].map((x, i) => ({ id: i, ar: x.ar, kind: x.kind, files: [...x.files] }));
mkdirSync(`${repo}/i18n`, { recursive: true });
writeFileSync(`${repo}/i18n/strings.json`, JSON.stringify(list, null, 0));
console.log(list.length, 'strings', list.reduce((a, x) => a + x.ar.length, 0), 'chars', list.filter(x => x.kind === 'tpl').length, 'templates');
