// Creates/updates the Android project and adds what the app needs:
// microphone (pronunciation lab, live call, speech input), speech recognition and TTS service visibility.
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const run = c => execSync(c, { stdio: 'inherit' });
if (!existsSync('android')) run('npx cap add android');
const mf = 'android/app/src/main/AndroidManifest.xml';
let x = readFileSync(mf, 'utf8');
const perms = ['android.permission.RECORD_AUDIO', 'android.permission.MODIFY_AUDIO_SETTINGS', 'android.permission.INTERNET'];
for (const p of perms) if (!x.includes(`"${p}"`)) x = x.replace('</manifest>', `    <uses-permission android:name="${p}" />\n</manifest>`);
if (!x.includes('android.speech.RecognitionService')) x = x.replace('</manifest>', `    <queries>\n        <intent><action android:name="android.speech.RecognitionService" /></intent>\n        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>\n    </queries>\n</manifest>`);
writeFileSync(mf, x);
// the version of the website that is inside: «dt-v236» → 236. A phone only accepts an update with a higher number
const v = readFileSync('sw.js', 'utf8').match(/const C='[a-z]+-v(\d+)'/)[1];
const gf = 'android/app/build.gradle';
writeFileSync(gf, readFileSync(gf, 'utf8').replace(/versionCode \d+/, `versionCode ${v}`).replace(/versionName "[^"]*"/, `versionName "${v}"`));
// dark theme: a WebView only tells the page about it when the theme of the app says it is not light
mkdirSync('android/app/src/main/res/values-night-v29', { recursive: true });
const st = readFileSync('android/app/src/main/res/values/styles.xml', 'utf8').match(/<style name="AppTheme.NoActionBar"[\s\S]*?<\/style>/)[0];
writeFileSync('android/app/src/main/res/values-night-v29/styles.xml', `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    ${st.replace('</style>', '    <item name="android:isLightTheme">false</item>\n    </style>')}\n</resources>\n`);
if (existsSync('assets/icon-only.png')) {
  try { run("npx @capacitor/assets generate --android --iconBackgroundColor '#ffcc00' --iconBackgroundColorDark '#151515' --splashBackgroundColor '#ffcc00' --splashBackgroundColorDark '#151515'"); }
  catch { console.warn('icon generation skipped'); }
}
run('npx cap sync android');
