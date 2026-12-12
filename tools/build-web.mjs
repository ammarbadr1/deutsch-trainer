// Copies the static web app into www/ for Capacitor (the site itself needs no build step).
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
const out = 'www';
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'icons', 'dict']) {
  if (existsSync(f)) cpSync(f, `${out}/${f}`, { recursive: true });
}
console.log('web assets copied to www/');
