// Copies the website into www/ for the Android app (the site itself needs no build step) and adjusts the few places
// that differ inside an app. Every replacement must be found, so a change on `main` cannot pass unnoticed.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const out = 'www', SITE = 'https://ammarbadr1.github.io/deutsch-trainer/';
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
// audio and dict are included, so everything plays and every word is found without internet
for (const f of ['index.html', 'privacy.html', 'manifest.webmanifest', 'css', 'fonts', 'js', 'pack', 'icons', 'dict', 'audio', 'yt']) cpSync(f, `${out}/${f}`, { recursive: true });
const edit = (file, from, to) => {
  const p = `${out}/${file}`, s = readFileSync(p, 'utf8');
  if (!s.includes(from)) throw new Error(`${file}: «${from}» not found; adjust tools/build-web.mjs`);
  writeFileSync(p, s.replaceAll(from, to));
};
// native.js runs first
edit('index.html', '<script src="pack/lang.js"></script>', '<script src="js/native.js"></script>\n<script src="pack/lang.js"></script>');
// inside the app the address is https://localhost: shared links must lead to the website
for (const f of ['js/path.js', 'js/social.js', 'js/achievements.js']) edit(f, 'location.origin+location.pathname', `'${SITE}'`);
edit('js/achievements.js', 'location.host+location.pathname', `'${SITE.replace('https://', '')}'`);
console.log('web assets copied to www/');
