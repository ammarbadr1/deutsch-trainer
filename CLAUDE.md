# Deutsch-Trainer — notes for AI coding agents

- Static PWA: `index.html`, `css/app.css`, classic scripts in `js/` sharing `window.DT`. No bundler.
- UI language is Arabic (RTL), addressed to a woman by default; `js/gender.js` converts UI text to masculine forms. Add new feminine imperatives/verbs to its `PAIRS` list.
- Any change to how something looks, feels or is interacted with: use the vendored skill `.claude/skills/ui-ux-pro-max` (MIT). Run its search from outside the skill folder, e.g.
  `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "bottom navigation" --domain ux`
  and go through `references/pro-rules.md` (Pre-Delivery Checklist) before delivering app UI.
- Keep the brand (gold `#ffcc00` + ink `#151515`, IBM Plex Sans Arabic/IBM Plex Sans). The skill's generated design system suggested a children's style and fonts without Arabic glyphs; it was not adopted (see `docs/mobile-ux.md`).
- Mobile app: Capacitor 8 (`capacitor.config.json`), Android project is generated in CI by `tools/prepare-android.mjs`; native speech plugins are used through `DT.native()` in `js/core.js` because Android WebView has no Web Speech API.
