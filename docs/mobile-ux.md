# Mobile UX decisions (ui-ux-pro-max)

Skill queries used: `--design-system "language learning education mobile app"` (twice, retried for adult learners), `"language learning" --domain product --rtl`, and `--domain ux` for bottom navigation, touch targets, safe areas, back navigation and reduced motion. Final pass: `references/pro-rules.md`.

| Rule (skill) | What changed |
|---|---|
| Bottom nav ≤ 5 items, predictable back (Navigation, HIGH) | 14 top tabs → 5 hubs in a bottom bar (اليوم، تعلّمي، تكلّمي، راجعي، تقدّمي). Inside a hub the top tabs act as a segmented sub‑navigation. Each hub remembers its last screen; tapping the active hub returns to its first screen. Views use `history.pushState`, so the browser/Android back button walks back through screens. |
| Touch targets ≥ 48dp, 8px spacing, pressed feedback (Touch, CRITICAL) | Bottom‑nav items 76×57px, chips/sub‑tabs 40–48px with gaps; `:active` brightness feedback that does not move layout; `touch-action: manipulation`. |
| Safe areas, content not hidden by fixed bars (Layout) | `viewport-fit=cover`; header/bottom bar/toasts/composer use `env(safe-area-inset-*)`; body padding equals bar height; landscape variant of the bar. |
| No emoji as icons (Style) | Emoji removed from UI text; tips get an SVG light‑bulb icon via CSS mask; nav uses one stroke‑icon family with `aria-hidden` and visible labels. |
| Focus indicator ≥ 3:1 (Accessibility) | Focus ring changed from gold‑on‑white (~1.4:1) to ink outline with gold halo. |
| Dark‑mode contrast checked separately | Badge text switches to dark on the light red used in dark mode. |
| Reduced motion | Existing global `prefers-reduced-motion` rule kept; new transitions are short and covered by it. |

Not adopted: the generated design system (Claymorphism, Baloo 2 / Comic Neue, indigo palette) targets children and landing pages, and its fonts have no Arabic glyphs; the product search flags RTL caveats for that style. The existing brand and Arabic typography were kept.
