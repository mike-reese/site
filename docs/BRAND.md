# Mike Reese Personal Brand System (Horology OS + Sheared Didone)

Every website, resume, chart, slide deck, tool, and interactive demo built for Mike Reese uses this palette, type scale, brand mark, and motion grammar. Approved by Mike on 2026-12-14.

Single sources of truth:
- CSS variables: `tokens.css`
- Machine-readable tokens: `tokens.json`
- Vector brand marks: `marks/sheared-didone*.svg`
- Raster PNG exports: `exports/sheared-didone-*.png`
- Visual reference sheet: `reference/brand-sheet.png` and `reference/brand-sheet.html`

Read colors and type sizes from `tokens.css` or `tokens.json`. Do not invent ad-hoc hex values or unauthorized type styles.

---

## 1. Color System — Asymmetric Triadic Horology

Anchored on **Sovereign Scarlet `#C80828`** (`OKLCH(0.5274, 0.2101, 23.46°)`) paired with **`+240°` Heat-Blued Steel Cobalt (`H ≈ 263.5°`)**, silver-opaline neutral grounds (`C = 0.004`), velvety midnight-cobalt dark chambers (`#12161D`), and **`+120°` Signal Green (`#03D625`)** strictly capped at `<= 0.1%` area for 5px live status jewels inside dark glass.

### Light Dial Neutrals (90% of viewport area)

| Name | Hex | OKLCH (`L, C, H`) | Token | Contrast vs `--bg` | Use |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Silver-Opaline | `#F5F6F9` | `0.973, 0.004, 271.4°` | `--mr-bg` | `1.00:1` | Primary page canvas; avoids pure `#FFFFFF` glare |
| Frosted Rhodium | `#EAECEF` | `0.942, 0.005, 258.3°` | `--mr-surface` | `1.10:1` | Recessed panels, pills, table headers, subtle stripes |
| Sapphire Plate | `#FFFFFF` | `1.000, 0.000, 0°` | `--mr-surface-hi` | `1.08:1` | Elevated cards and 1px top specular bevel lip |
| Midnight Obsidian | `#12161D` | `0.199, 0.015, 261.6°` | `--mr-ink` | `16.78:1` (AAA) | Primary headings, icons, active high-contrast controls |
| Cobalt Charcoal | `#202632` | `0.268, 0.024, 264.0°` | `--mr-ink-body` | `14.03:1` (AAA) | Long-form body prose |
| Dial Index Slate | `#5E6778` | `0.512, 0.029, 263.2°` | `--mr-slate` | `5.27:1` (AA) | Metadata, captions, subordinate labels (strictly below Scarlet) |
| Dial Hairline | `#D2D6E0` | `0.872, 0.013, 265°` | `--mr-rule` | `1.36:1` | 1px architectural grid lines and card borders |
| Strong Rule | `#7E8799` | `0.620, 0.026, 264°` | `--mr-rule-strong` | `3.34:1` (AA UI) | Interactive borders, focus baselines, control tracks |

### Sovereign Accents & Semantic States (<= 2% of viewport area)

| Name | Hex | OKLCH (`L, C, H`) | Token | Contrast | Use |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Sovereign Scarlet** | `#C80828` | `0.527, 0.210, 23.5°` | `--mr-scarlet` | `5.52:1` on `--mr-bg` | Primary brand anchor, primary CTA fill (`#F1F3F8` ink), active silk filaments, active lens bar, fault accents (cap at `1%–5%` viewport area) |
| Deep Scarlet | `#99001A` | `0.431, 0.174, 23.7°` | `--mr-scarlet-deep` | `8.23:1` on `--mr-bg` | Small inline links, pressed button state |
| Silk Scarlet | `#F46A82` | `0.695, 0.175, 16°` | `--mr-scarlet-silk` | Decorative | Luminous filament leading tip, 1px sapphire refraction highlight |
| Dark-Enamel Scarlet | `#FF94A2` | `0.782, 0.130, 14°` | `--mr-dark-scarlet-text` | `8.55:1` on `--mr-dark-bg` | Scarlet-tinted text strictly inside dark `#12161D` chambers |
| **Heat-Blued Cobalt** | `#1848CA` | `0.463, 0.207, 264.1°` | `--mr-cobalt` | `6.89:1` on `--mr-bg` | Secondary references, protocol tags, diagram wire series 2, Sheared Didone stepper fiducial |
| Luminous Cobalt | `#5889FF` | `0.655, 0.183, 264.8°` | `--mr-cobalt-spark` | `5.56:1` on `--mr-dark-bg` | Cobalt accent text and traces inside dark `#12161D` chambers |
| Verified Green | `#0C7A3A` | `0.506, 0.138, 149°` | `--mr-signal-ink` | `5.03:1` on `--mr-bg` | Light-ground pass / verified receipt labels |
| Signal Jewel | `#03D625` | `0.760, 0.250, 143.5°` | `--mr-signal-jewel` | `9.19:1` on `--mr-dark-bg` | Strictly `<= 0.1%` area: 5px live/verified status jewel inside `#12161D` dark glass only |

### Midnight-Cobalt Dark Chambers (Inspectors, Live Sandboxes, Code & Charts)

| Name | Hex | Token | Contrast vs `--mr-dark-bg` | Use |
| :--- | :--- | :--- | :--- | :--- |
| Midnight Enamel | `#12161D` | `--mr-dark-bg` | `1.00:1` | Atelier inspector, dark proof chambers, code blocks, avatar chassis |
| Elevated Enamel | `#1A202B` | `--mr-dark-surface` | `1.12:1` | Recessed controls and console panes inside dark chambers |
| Opaline Dark Ink | `#F1F3F8` | `--mr-dark-ink` | `16.33:1` (AAA) | Primary dark-surface text (no harsh `#FFFFFF` on `#000000` halation) |
| Muted Enamel Ink | `#9099AD` | `--mr-dark-slate` | `6.34:1` (AA) | Secondary dark-surface metadata |
| Enamel Hairline | `#2A3242` | `--mr-dark-rule` | `1.38:1` | 1px dark-chamber borders and grid rules |

### Hard Color Laws
1. **Never set text in raw `#C80828` on dark `#12161D` surfaces** (`APCA Lc -24.1` fail). On dark surfaces, use `#C80828` only for solid CTA fills with `#F1F3F8` text, `1.5px` silk filaments, or beacons; use `--mr-dark-scarlet-text` (`#FF94A2`) for scarlet-tinted dark text.
2. **Never use `#000000` on `#FFFFFF` or `#FFFFFF` on `#000000`.** Keep calibrated Silver-Opaline `#F5F6F9` and Midnight Enamel `#12161D`.
3. **Chronograph Separation.** Keep Scarlet and Cobalt semantically distinct: Scarlet owns brand anchor, primary action, and active silk current; Cobalt owns secondary references, formal specs, and secondary chart series; Signal Jewel `#03D625` appears only as a 5px indicator inside dark glass.

---

## 2. Typography — Strictly Upright (ZERO Italics Rule)

**Hard Rule:** **Eradicate italicized display and heading fonts everywhere.** Italic serifs reduce legibility for human readers and violate `Experience First`. Load and render strictly upright (`font-style: normal`) weights across `Newsreader`, `Schibsted Grotesk`, and `Azeret Mono`.

Google Fonts import (upright axes only):
```
https://fonts.googleapis.com/css2?family=Azeret+Mono:wght@400;500&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&family=Schibsted+Grotesk:wght@400;500;600;700&display=swap
```

| Role | Typeface | Style | Weight | Size | Line Height | Tracking | Use |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / Hero H1** | `Newsreader` | Upright only | `400`–`500` | `clamp(2.75rem, 4.2vw, 3.85rem)` (`44px–62px`) | `1.06` | `-0.022em` | Hero titles, major folio display headlines |
| **Section H2** | `Newsreader` | Upright only | `400`–`500` | `clamp(1.85rem, 2.8vw, 2.45rem)` (`30px–39px`) | `1.14` | `-0.018em` | Major section headings (`Four chapters of production systems, built end-to-end.`) |
| **Card / Subhead H3** | `Schibsted Grotesk` | Upright | `600` | `1.25rem–1.4rem` (`20px–22px`) | `1.26` | `-0.015em` | Project cards, node titles, instrument headers |
| **Body Prose** | `Schibsted Grotesk` | Upright | `400`–`500` | `1.0625rem` (`17px`) | `1.58` | `0em` | Main prose; enforce `max-width: 64ch` (`55–72ch` band) |
| **Compact UI / Card Copy** | `Schibsted Grotesk` | Upright | `400`–`500` | `0.875rem–0.9375rem` (`14px–15px`) | `1.48` | `0em` | Card summaries, inspector captions, nav items |
| **Eyebrow / Section Index** | `Azeret Mono` | Upright | `500` | `0.72rem–0.75rem` (`11.5px–12px`) | `1.25` | `+0.08em` | Uppercase metadata tags, caliber indices, timestamps |
| **Telemetry / Code / KPI** | `Azeret Mono` | Upright | `400`–`500` | `0.8125rem–0.9375rem` (`13px–15px`) | `1.45` | `0em` | `font-variant-numeric: tabular-nums lining-nums` mandatory |

---

## 3. Brand Mark — Sheared Didone (`MR / M`)

**Disjoint Harmony Concept:** An 18th-century chiseled Didone Roman `M` (razor hairlines, massive right pillar, concave bracketed serifs) mis-exposed `+6u` off-axis by a ruthless `#C80828` sovereign scarlet EUV photolithography laser beam and punctuated by a `#1848CA` (light) / `#5889FF` (dark) heat-blued cobalt wafer stepper fiducial.

### Canonical Files
- `marks/sheared-didone.svg` — Adaptive favicon & inline web SVG (automatically switches ink/cobalt for dark tabs via `@media (prefers-color-scheme: dark)`).
- `marks/sheared-didone-light.svg` — Fixed light-background vector (`#12161D` / `#C80828` / `#1848CA`).
- `marks/sheared-didone-dark.svg` — Fixed dark-background vector (`#F1F3F8` / `#E5193B` / `#5889FF`).
- `marks/sheared-didone-dark-tile.svg` — Rounded Midnight-Cobalt `#12161D` chassis for GitHub avatar, OpenGraph, and Apple Touch Icon.
- `marks/sheared-didone-mono.svg` — `currentColor` 1-bit stencil (all segments separated by `>= 3u` kerf).
- `exports/sheared-didone-{16,32,64,180,512}.png` and `exports/sheared-didone-avatar-512.png`.

### Usage & Motion Rules
- **Clearspace:** Minimum `12.5%` of mark width (`8u` on a `64u` grid) around all sides.
- **Minimum size:** `16×16px` (browser favicon).
- **Signature hover motion:** On hover, smoothly glide the lower sheared `M` paths `-6u` left back into classical alignment (`320ms cubic-bezier(0.16, 1, 0.3, 1)`) while the scarlet laser brightens, then release cleanly back to sheared tension on leave.
- **Do not** stretch, add drop shadows to the vector paths, or replace the Didone serif geometry with a sans-serif `M`.

---

## 4. Motion & Silk Current Grammar

- **Primary liquid deceleration:** `--mr-ease-silk: cubic-bezier(0.16, 1, 0.3, 1)` (`280–380ms`) — zero overshoot, zero cartoon bounce.
- **Watch-hand escapement settle:** `--mr-ease-escapement: cubic-bezier(0.22, 1, 0.36, 1)` (`320–440ms`).
- **Silk currents & charts:** Smooth cubic-Bezier SVG filaments (`stroke-dashoffset` tapered packets) and damped `<canvas>` silk waveforms (`lerp 0.08`, zero jagged cyberpunk arcs).
- **Tamper / error state:** Restrained single `2px` damped horizontal recoil (`260ms`) + top scarlet hairline sweep — never harsh arcade shaking.
- **Audio:** Optional synthesized watch-crown and crystal harmonic Web Audio API chimes, strictly muted by default (`Audio: Off`).
- **Accessibility:** Honor `@media (prefers-reduced-motion: reduce)` by collapsing spatial motion to crisp instant state changes; enforce `>= 44×44px` interactive hit targets (Fitts's Law).

---

## 5. Rules for Agents

1. Import `tokens.css` or `tokens.json` in every personal site, tool, chart, or document. Do not invent new hex codes without Mike's explicit sign-off.
2. Never use italicized `Newsreader` or any italicized display/heading font. Keep all display and heading typography strictly upright.
3. Never set body or label text in raw `#C80828` on dark `#12161D` backgrounds; use `#FF94A2` or `#5889FF`.
4. Always use `font-variant-numeric: tabular-nums lining-nums` on live metrics, dates, tables, and counters.
5. Keep `#C80828` scarlet to `1%–5%` of viewport area and `#03D625` signal green strictly to `5px` jewels inside dark glass.
