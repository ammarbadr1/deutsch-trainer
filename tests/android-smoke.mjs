/* Tries the Android app in an emulator (.github/workflows/android.yml): node tests/android-smoke.mjs app.apk outDir
   Everything after the first start runs in flight mode. Writes report.txt and pictures of the screen. */
import { _android } from 'playwright-core';
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
const [apk, out] = process.argv.slice(2), PKG = 'io.github.ammarbadr1.deutschtrainer.app';
mkdirSync(out, { recursive: true });
const RP = `${out}/report.txt`; writeFileSync(RP, '');
const log = s => { console.log(s); appendFileSync(RP, s + '\n'); };
const adb = c => execSync(`adb ${c}`, { encoding: 'utf8', maxBuffer: 1e8 }).trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0;
const check = async (name, f) => { try { const r = await f(); log(`ok    ${name}${r === undefined ? '' : ': ' + JSON.stringify(r)}`); } catch (e) { bad++; log(`FAIL  ${name}: ${String(e && e.message || e).slice(0, 600)}`); } };
const must = (x, why) => { if (!x) throw new Error(why); };
const shot = n => { try { execSync(`adb exec-out screencap -p > ${out}/${n}.png`); } catch (e) { log('no picture ' + n); } };

adb('shell settings put global hide_error_dialogs 1'); // a slow emulator: «Launcher isn't responding» would take the key presses
adb(`install -r ${apk}`);
let dev, page;
const open = async () => {
  if (dev) await dev.close().catch(() => {});
  adb(`shell am force-stop ${PKG}`); adb(`shell am start -W -n ${PKG}/.MainActivity`);
  [dev] = await _android.devices(); dev.setDefaultTimeout(60000);
  page = await (await dev.webView({ pkg: PKG })).page(); page.setDefaultTimeout(30000); await page.emulateMedia({ colorScheme: null }); // else Playwright always says «light»
  await page.waitForFunction(() => window.DT && DT.show && document.readyState === 'complete');
  await sleep(2500);
};
await check('first start', open); shot('1-first-start');
await check('inside the app', async () => page.evaluate(() => ({ ua: navigator.userAgent, at: location.href, plugins: Object.keys(Capacitor.Plugins) })));
await page.evaluate(() => {
  localStorage.setItem('dt_lang_chosen', 'true'); localStorage.setItem('dt_prefs_v1', JSON.stringify({ lang: 'ar' }));
  localStorage.setItem('dt_profile_v1', JSON.stringify({ name: 'سامي', nameLat: 'Sami', goals: ['dtz'], needs: [], level: 'A1', goalMin: 10, gender: 'm', other: '', prof: '', planSet: true }));
  localStorage.setItem('dt_tours_v1', JSON.stringify({ today: 1, path: 1, learnhub: 1, progress: 1, settings: 1, grammar: 1, skills: 1 }));
});
adb('shell cmd connectivity airplane-mode enable'); await sleep(3000);
await check('start in flight mode', open); shot('2-today-offline');
await check('really no internet', async () => must(!(await page.evaluate(() => fetch('https://ammarbadr1.github.io/deutsch-trainer/').then(() => true, () => false))), 'still online'));
await check('no service worker, no download card', async () => { const r = await page.evaluate(async () => ({ sw: (await navigator.serviceWorker.getRegistrations()).length, card: getComputedStyle(document.querySelector('#offCard')).display })); must(!r.sw && r.card === 'none', JSON.stringify(r)); });
await check('every recording is inside', async () => { const r = await page.evaluate(async () => { const m = Object.values(await (await fetch('audio/manifest.json')).json()).filter(e => e.file); const miss = []; for (const e of m) { const x = await fetch(e.file).catch(() => null); if (!x || !x.ok || (await x.blob()).size < 500) miss.push(e.file); } return { all: m.length, miss }; }); must(r.all > 500 && !r.miss.length, JSON.stringify(r).slice(0, 500)); return r.all; });
for (const f of Object.values(JSON.parse(readFileSync('audio/manifest.json', 'utf8'))).filter((e, i, a) => e.file && a.findIndex(x => x.file.split('/')[1] === e.file.split('/')[1]) === i).map(e => e.file))
  await check('plays ' + f, async () => {
    await page.touchscreen.tap(5, 300).catch(() => {});
    const r = await page.evaluate(async f => { const a = new Audio(f); await a.play(); await new Promise(r => setTimeout(r, 1200)); const t = { at: a.currentTime, of: a.duration }; a.pause(); let on = false; addEventListener('dt:clip', e => { if (e.detail.on) on = true; }); setTimeout(() => DT.stopSpeak(), 1200); const ok = await DT.playClip(f); return { ...t, on, ok }; }, f);
    must(r.at > .3 && r.on && r.ok, JSON.stringify(r)); return Math.round(r.of);
  });
await check('dictionary', async () => page.evaluate(async () => { const i = await (await fetch('dict/index.json')).json(); return Object.keys(i).slice(0, 4); }));
await check('device voices', async () => page.evaluate(async () => { for (let i = 0; i < 20 && !speechSynthesis.getVoices().length; i++) await new Promise(r => setTimeout(r, 500)); const v = speechSynthesis.getVoices(); return { all: v.length, de: v.filter(x => /^de/.test(x.lang)).map(x => x.name).slice(0, 5) }; }));
await check('device voice speaks and ends', async () => page.evaluate(() => new Promise((ok, no) => { const u = new SpeechSynthesisUtterance('Guten Morgen'), ev = []; u.lang = 'de-DE'; u.onstart = () => ev.push('start'); u.onboundary = e => ev.push('b' + e.charIndex); u.onend = () => ok([...ev, 'end']); u.onerror = e => ok([...ev, 'error ' + e.error]); speechSynthesis.speak(u); setTimeout(() => no(new Error('never ended: ' + ev)), 20000); })));
await check('stopping the voice', async () => page.evaluate(() => new Promise((ok, no) => { const u = new SpeechSynthesisUtterance('Guten Morgen, wie geht es Ihnen heute?'); u.onend = u.onerror = e => ok(e.type); speechSynthesis.speak(u); setTimeout(() => speechSynthesis.cancel(), 300); setTimeout(() => no(new Error('never ended')), 5000); })));
adb(`shell pm grant ${PKG} android.permission.RECORD_AUDIO`);
await check('microphone', async () => page.evaluate(async () => { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); const n = s.getAudioTracks().length; s.getTracks().forEach(t => t.stop()); return n; }));
await check('speech recognition ends by itself', async () => page.evaluate(() => new Promise((ok, no) => { const r = new webkitSpeechRecognition(), ev = []; r.lang = 'de-DE'; r.onstart = () => ev.push('start'); r.onerror = e => ev.push('error ' + e.error); r.onend = () => ok([...ev, 'end']); r.start(); setTimeout(() => no(new Error('never ended: ' + ev)), 25000); })));
await check('backup file is saved on the phone', async () => { await page.evaluate(() => DT.exportAll()); await sleep(3000); shot('3-backup'); const l = adb('shell ls -l /sdcard/Documents'); must(/\.json/.test(l), l); return l; });
for (const v of ['path', 'learnhub', 'grammar', 'skills', 'review', 'progress', 'settings'])
  await check('screen ' + v, async () => { await page.evaluate(v => DT.show(v), v); await sleep(2500); shot('4-' + v);
    const on = await page.evaluate(() => [...document.querySelectorAll('[id^=v-]')].filter(x => !x.hidden && x.offsetHeight > 100).map(x => x.id).join()); must(on === 'v-' + v, 'shows ' + on); });
await check('back button goes back, then to the background', async () => {
  await page.evaluate(() => DT.show('today')); await sleep(600); await page.evaluate(() => DT.show('settings')); await sleep(600);
  adb('shell input keyevent 4'); await sleep(1200);
  const v = await page.evaluate(() => ['today', 'settings'].filter(x => !document.querySelector('#v-' + x).hidden)); must(v.join() === 'today', 'shows ' + v);
  for (let i = 0; i < 3; i++) { adb('shell input keyevent 4'); await sleep(900); }
  const top = adb('shell dumpsys activity activities').match(/topResumedActivity=.*/) || ['']; must(!top[0].includes(PKG), top[0]); must(adb(`shell pidof ${PKG}`), 'was closed');
});
await check('dark theme', async () => { adb('shell cmd uimode night yes'); await open(); shot('5-dark'); const c = await page.evaluate(() => [matchMedia('(prefers-color-scheme: dark)').matches, getComputedStyle(document.body).backgroundColor]); must(c[0], c.join()); return c; });
adb('shell cmd uimode night no'); adb('shell cmd connectivity airplane-mode disable'); await sleep(8000);
await check('online again', async () => { await open(); must(await page.evaluate(() => fetch('https://firestore.googleapis.com/').then(() => true, () => fetch('https://www.youtube.com/', { mode: 'no-cors' }).then(() => true, () => false))), 'offline'); });
/* with internet the emulator can fetch the German voice, which is not on it at first */
await check('device voice says a whole sentence', async () => { let r; for (let i = 0; i < 6; i++) { r = await page.evaluate(() => new Promise(ok => { const u = new SpeechSynthesisUtterance('Guten Morgen, wie geht es Ihnen?'), ev = []; u.lang = 'de-DE'; u.onstart = () => ev.push('start'); u.onboundary = e => ev.push(e.charIndex); u.onend = () => ok([...ev, 'end']); u.onerror = e => ok([...ev, 'error ' + e.error]); speechSynthesis.speak(u); setTimeout(() => ok([...ev, 'never ended']), 15000); })); if (r.at(-1) === 'end') return r; await sleep(5000); } throw new Error(r.join()); });
await check('YouTube player', async () => { const r = await page.evaluate(vid => new Promise(ok => { const d = document.createElement('div'); d.id = 'ytt'; document.body.prepend(d); const ev = []; window.onYouTubeIframeAPIReady = () => new YT.Player('ytt', { videoId: vid, playerVars: { origin: location.origin }, events: { onReady: e => { ev.push('ready'); e.target.mute(); e.target.playVideo(); }, onStateChange: e => ev.push('state ' + e.data), onError: e => ev.push('error ' + e.data) } }); const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s); setTimeout(() => ok(ev), 15000); }), '3zpz4Nj6PM8'); await page.evaluate(() => scrollTo(0, 0)); shot('6-youtube'); must(r.includes('ready'), r.join()); return r; });
writeFileSync(`${out}/logcat.txt`, adb('logcat -d -t 3000').split('\n').filter(l => /Capacitor|chromium|AndroidRuntime|FATAL/.test(l)).join('\n') || '-');
log(bad ? `${bad} failed` : 'all passed');
await dev.close().catch(() => {});
process.exit(bad ? 1 : 0);
