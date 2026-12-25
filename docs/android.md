# Android app (branch `mobile`)

The app is the website of `main` inside Capacitor 8, with all recordings and the dictionary, so it works without internet. It does not update itself: a new version needs a new APK.

- **New version**: merge `main` into `mobile` and push. `js/`, `css/` and `pack/` stay as on `main`; what an app needs differently is in `js/native.js` (voice, speech recognition, back button, sharing, saving files) and `tools/build-web.mjs` (what is copied; links to the website).
- GitHub (`.github/workflows/android.yml`) builds it, tries it in an emulator in flight mode (`tests/android-smoke.mjs`) and leaves `app-release-unsigned.apk`, `report.txt` and pictures in a **draft** release.
- **Signing**: always with the same key, otherwise a phone refuses the update. The key is never in this public repository; it is kept in the project's private files. `apksigner sign --ks <key> --out Deutsch-Trainer.apk app-release-unsigned.apk`
- The version number comes from `C` in `sw.js`.
- The builds until December 2026 had the id `io.github.ammarbadr1.deutschtrainer` and a new random key each time. This app has the id `….deutschtrainer.app`, so it stands beside an old one and deletes nothing.
- Not in the app: signing in with Google (Google refuses embedded browsers); signing in with an e-mail address works.
