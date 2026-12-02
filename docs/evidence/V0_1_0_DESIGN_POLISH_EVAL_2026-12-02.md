# Ninerr v0.1.0 Design Polish & Multimodal Evaluation Evidence (2026-12-02)

- **Branch:** `feat/v0-1-0-product-polish-and-design-quality` (built on Wave 4 baseline `9679cdbc45180279b0fde06cfaf18a5d1e724940` / `19211d5`)
- **Human Evaluation Status:** `isHumanJudgment: false` (`humanRubricStatus: "unmeasured-pending-human-evaluation"`, `humanAesthetic: null`, `humanUx: null`) — every qualitative score in Section 3 is **AI evaluation evidence**, never human evaluation evidence.
- **Deterministic Network Egress:** `0` unmocked network requests (`cdpBlockedRequests = 0`, `networkAttempts = 0`).

---

## 1. Side-by-Side Progression: Wave 4 (`19211d5`) vs `v0.1.0` Product Polish

| Evaluation Suite | Metric | Wave 4 Baseline | `v0.1.0` Polish | Delta / Outcome |
| --- | --- | --- | --- | --- |
| `scripts/benchmark.mjs` (14 categories, static) | Automated mean (`65` max) | — | **`64.44 / 65` (`99.1%`)** | Option A `taste:mobile-touch-target` strengthened to detect `minHeight`/`minWidth` `< 44px` at baseline |
| Comparative Static (14 tasks) | Arm A (no Ninerr) | — | `39.60 / 65` (`defects=55`, `resp=1/14`) | Unchanged broken fixed-width stub baseline |
| | Arm C (other static skill) | — | `59.30 / 65` (`defects=2`, `rtl=13/14`) | Accessible stub with `rtl` alignment bug |
| | **Arm B (with Ninerr)** | `64.34 / 65` | **`64.55 / 65` (`99.28%`, `defects=0`, `resp=14/14`, `rtl=14/14`)** | **`+0.21` pts**, `a11y=100`, `cons=91`, `cq=100`, `func=100`, `repairs=11` |
| Comparative `--vision` (14 tasks, headless Edge) | Arm A (no Ninerr) | — | `39.55 / 65` (`defects=120`, `resp=1/14`) | Real browser exposes mobile overflow & contrast failures |
| | Arm C (other static skill) | — | `59.24 / 65` (`defects=2`, `rtl=13/14`) | Fails `arabic-rtl-workspace` & `complex-existing-redesign` |
| | **Arm B (with Ninerr)** | `62.68 / 65` | **`63.91 / 65` (`98.34%`, `defects=0`, `resp=14/14`, `rtl=14/14`)** | **`+1.23` pts**, **`14 / 14` task wins**, `0` rendered errors |
| Blinded Multimodal AI (6 tasks, 2 fresh judges) | `isHumanJudgment` | `false` (`human=null`) | **`false` (`human=null`)** | Blinded AI evidence only; human review unmeasured |
| | Arm A (no Ninerr) | `4.67 / 35` (`0/6`) | `3.50 / 35` (`0/6` wins) | Fixed `960px` clipping, low contrast, missing landmarks |
| | Arm C (other static skill) | `8.67 / 35` (`0/6`) | `10.58 / 35` (`0/6` wins) | Base CSS hygiene improved; remains generic 3-element stub |
| | **Arm B (with Ninerr)** | `17.75 / 35` (`6/6`) | **`28.42 / 35` (`6/6` wins)** | **`+10.67 / 35` (`+60.1%` relative gain)**; Aesthetic `16.25/20`, UX `12.17/15` |

---

## 2. Concrete Defects Fixed & Regression Coverage Added

Every confirmed defect surfaced during Wave 4 blinded visual inspection was repaired across the generator/export/component layers and covered by [tests/responsive-a11y-polish.test.mjs](../../tests/responsive-a11y-polish.test.mjs):

1. **Base CSS Hygiene & Keyboard Focus ([packages/studio-host/src/code.ts](../../packages/studio-host/src/code.ts)):**
   - Added `@layer ninerr-base` prior to preserved `@layer ninerr-canvas` enforcing `*, *::before, *::after { box-sizing: border-box; }`, default visible focus outlines (`:where(a, button, input, select, textarea, summary, [tabindex]):focus-visible`), fluid media (`img, svg, video { max-width: 100%; height: auto; }`), and reduced-motion guards on `.ninerr-interactive`.
2. **Dark & Editorial Muted Text Contrast ([packages/design-intelligence/src/archetypes.mjs](../../packages/design-intelligence/src/archetypes.mjs)):**
   - Raised `DIRECTION_PALETTES.*.dark.textMuted` luminance floors (`#a5b4c8`, `#b8b2ac`, `#b4b4bd`) so muted captions and secondary table labels meet WCAG AA contrast across dark themes.
3. **48 Native Components Responsive & Landmark Refinements ([packages/component-sources/src/ninerr-components.mjs](../../packages/component-sources/src/ninerr-components.mjs)):**
   - Added `safeHeadingTag` and `textRunsWithLtr` helpers; defaulted `card` headings to `"h2"` for sequential heading hierarchies (`h1 -> h2 -> h3`).
   - Made `badge` self-size (`width: fit-content`, `align-self: flex-start`), wrapped `navbar` (`>=36px` links) and `breadcrumbs` (`>=32px` links), switched `tabs` to wrapping with `>=40px` height, updated `pricing-tiers` and `metric-strip` to `repeat(auto-fit, ...)`, changed `feature-grid` to responsive asymmetric flex, and applied fluid `max-width` + CSS logical borders (`border-inline-start` / `border-inline-end`) across `command-bar`, `drawer-sheet`, `dropdown-menu`, `slide-over-drawer`, `combobox`, `kanban-column`, `sidebar-nav`, `toast-alert`, and `data-table`.
   - Eliminated nested `<main>` landmarks inside `rtl-app-shell` and `dashboard-shell` (switching inner content containers to `<div role="region">`), wrapped flex split layouts cleanly at `375px` and `320px`, and added localized Arabic (`ar-SA`) copy with `<span dir="ltr" style="unicode-bidi: isolate">` isolation for embedded Latin metrics (`SLA 99.4%`, `18ms`, `Shift+Enter`) in `chat-thread` and `prompt-composer` (`<bdi>` is stripped to `div` by `@ninerr/renderer`, whereas isolated `<span dir="ltr">` preserves `0` dropped nodes in `planElement`).
4. **Touch-Target Inspection Alignment ([packages/design-intelligence/src/taste.mjs](../../packages/design-intelligence/src/taste.mjs), [tests/benchmark.test.mjs](../../tests/benchmark.test.mjs)):**
   - Strengthened `taste.mjs` target-size inspection to check CSS `min-height` and `min-width` on interactive tags so `taste:mobile-touch-target` fires reliably at baseline and auto-repairs in `improveDesignInMemory` without changing evaluation pass criteria.
5. **Contextual Content, Landmark Ordering, & Recommended Directions ([packages/studio-host/src/workflow.ts](../../packages/studio-host/src/workflow.ts), [packages/studio-host/src/comparative-eval.ts](../../packages/studio-host/src/comparative-eval.ts)):**
   - Wired `directionIndex` to `planned.recommendedDirectionId`, ordered `navbar` (`<header>`) before `<h1>`, suppressed duplicate `<h1>` when `hero-section` is composed, ordered `ai-chat-workspace` as `chat-thread` -> `tool-call-card` -> `prompt-composer`, populated domain/locale-specific `COMPARATIVE_TASK_CONTENT` across all 13 greenfield tasks, and updated `mcp.ts` `guide` copy from `41` to `48` components across `8` categories.
6. **Real-Browser Regression Test ([tests/responsive-a11y-polish.test.mjs](../../tests/responsive-a11y-polish.test.mjs)):**
   - Verifies exact CSS reset/focus-visible/single-`<main>`/header-before-`h1`/RTL contracts statically, plus headless Edge inspection across `desktop`, `mobile` (`375px`), and `compact-mobile` (`320px`) on 8 representative tasks asserting `0px` horizontal overflow, `[]` low-contrast findings, `[]` `< 24px` touch targets, `0` vision errors, and `0` egress requests.

---

## 3. Detailed 14-Task Comparative Evaluation Results (Static & Edge `--vision`)

All 14 comparative tasks were evaluated after the final polish edits (static 14-task comparative suite verified identical after all `comparative-eval.ts` edits; 14-task Edge `--vision` executed across `desktop`, `mobile`, and `compact-mobile`, with `creative-studio --vision` independently re-verified identical at `63.75/65` / `defects=0` after the `"cotton stock"` edit):

| Task ID | Static `armA` (`def`) | Static `armC` (`def`) | Static `armB` (`def`, `rep`) | `--vision` `armA` (`def`) | `--vision` `armC` (`def`) | `--vision` `armB` (`def`, `cons`, `rep`) |
| --- | --- | --- | --- | --- | --- | --- |
| `saas-dashboard` | `39.55` (`4`) | `59.55` (`0`) | **`64.70`** (`0`, `1`) | `39.55` (`9`) | `59.55` (`0`) | **`63.95`** (`0`, `94`, `1`) |
| `developer-tools` | `39.55` (`4`) | `59.55` (`0`) | **`64.50`** (`0`, `1`) | `39.55` (`9`) | `59.55` (`0`) | **`63.75`** (`0`, `90`, `1`) |
| `ai-chat-workspace` | `39.55` (`4`) | `59.55` (`0`) | **`64.50`** (`0`, `1`) | `39.55` (`9`) | `59.55` (`0`) | **`63.75`** (`0`, `90`, `1`) |
| `healthcare-clinical` | `39.55` (`4`) | `59.55` (`0`) | **`64.50`** (`0`, `0`) | `39.55` (`9`) | `59.55` (`0`) | **`63.75`** (`0`, `90`, `1`) |
| `ecommerce-storefront` | `39.55` (`4`) | `59.55` (`0`) | **`64.50`** (`0`, `1`) | `39.55` (`9`) | `59.55` (`0`) | **`63.75`** (`0`, `90`, `1`) |
| `product-landing` | `39.55` (`4`) | `59.55` (`0`) | **`64.50`** (`0`, `1`) | `38.80` (`9`) | `59.55` (`0`) | **`63.75`** (`0`, `90`, `1`) |
| `enterprise-console` | `39.55` (`4`) | `59.55` (`0`) | **`64.50`** (`0`, `1`) | `39.55` (`9`) | `59.55` (`0`) | **`63.75`** (`0`, `90`, `1`) |
| `mobile-first-app` | `39.55` (`4`) | `59.55` (`0`) | **`64.50`** (`0`, `1`) | `39.55` (`9`) | `59.55` (`0`) | **`63.75`** (`0`, `90`, `1`) |
| `forms-onboarding` | `39.55` (`4`) | `59.55` (`0`) | **`64.50`** (`0`, `1`) | `39.55` (`9`) | `58.80` (`0`) | **`63.75`** (`0`, `90`, `1`) |
| `analytics-observability` | `39.55` (`4`) | `59.55` (`0`) | **`64.50`** (`0`, `0`) | `39.55` (`9`) | `59.55` (`0`) | **`64.50`** (`0`, `90`, `0`) |
| `creative-studio` | `39.55` (`4`) | `59.55` (`0`) | **`64.50`** (`0`, `0`) | `39.55` (`9`) | `59.55` (`0`) | **`63.75`** (`0`, `90`, `1`) |
| `technical-docs` | `39.55` (`4`) | `59.55` (`0`) | **`64.50`** (`0`, `1`) | `39.55` (`9`) | `59.55` (`0`) | **`63.75`** (`0`, `90`, `1`) |
| `arabic-rtl-workspace` | `38.30` (`4`) | `58.30` (`1`) | **`64.50`** (`0`, `1`) | `38.30` (`9`) | `58.30` (`1`) | **`63.75`** (`0`, `90`, `1`) |
| `complex-existing-redesign` | `41.50` (`3`) | `57.25` (`1`) | **`65.00`** (`0`, `1`) | `41.50` (`3`) | `57.25` (`1`) | **`65.00`** (`0`, `100`, `1`) |
| **Mean (`65` max)** | **`39.60`** | **`59.30`** | **`64.55`** (`0` def) | **`39.55`** | **`59.24`** | **`63.91`** (`0` def) |

---

## 4. Blinded Multimodal AI Evaluation (`v0.1.0` Polish)

- **Pack Determinism:** Generated with `seed = 20261203` (`packSha256 = 05d4de56b5494d8a9b9466b04288e0141400e64c90e0003d988ac75ee924e42a`) over `[saas-dashboard, developer-tools, ai-chat-workspace, healthcare-clinical, ecommerce-storefront, arabic-rtl-workspace]` (unaffected by the subsequent `"cotton stock"` edit on `creative-studio` and the `mcp.ts` help text fix).
- **Judge Setup & Agreement:** Two fresh isolated research judges (`judge-alpha` `gemini-research-reviewer-a` [`1b144b80-3d8f-4c04-8d10-9948d0118e4f`] and `judge-beta` `gemini-research-reviewer-b` [`56a7b7a4-09bf-4675-beaf-a5f0701fcb55`]), both flagged `isHuman: false`, inspected scrubbed desktop (`1440x900`) and mobile (`375x812`) PNG screenshots plus anonymized HTML:
  - `comparedCandidatePairs`: `18`
  - `meanAbsDiffAesthetic20`: `0.33`
  - `meanAbsDiffUx15`: `0.44`
  - `meanAbsDiffTotal35`: `0.78`
  - `within3PtsRate`: `1.00` (`18/18` pairs within `3` points)
  - `pairwiseRankConcordance`: `1.00`

| Task (`winner`) | Arm (`candidateId`) | `judge-alpha` (`A+UX=T`) | `judge-beta` (`A+UX=T`) | Mean (`35` max) | Remaining Strengths & Constructive Judge Critiques |
| --- | --- | --- | --- | --- | --- |
| `saas-dashboard` (`armB`) | `armA` (`candidate-3`) | `3 + 2 = 5` | `2 + 1 = 3` | `4.0` | `960px` clipping at `375px`; `11px` `#94a3b8` (`~2.6:1`) and `#3b82f6` CTA contrast failures; `div`/`h3`. |
| | `armC` (`candidate-1`) | `6 + 5 = 11` | `6 + 5 = 11` | `11.0` | Clean contrast, `:focus-visible`, `44px` CTA; penalized as an empty 3-element placeholder stub. |
| | **`armB` (`candidate-2`)** | `16 + 12 = 28` | `16 + 12 = 28` | **`28.0`** | Crisp Horizon RevOps hierarchy, `$14.8M ARR` `tabular-nums`, mobile table scroll; docked for sparse single-KPI density, `<header>` inside `<main>`, and `36px`/`40px` targets under `44px`. |
| `developer-tools` (`armB`) | `armA` (`candidate-2`) | `2 + 2 = 4` | `2 + 1 = 3` | `3.5` | `960px` dark stub clipping mobile; illegible `#475569` on `#111827` (`~2.1:1`), `div`/`h3`. |
| | `armC` (`candidate-1`) | `6 + 5 = 11` | `6 + 5 = 11` | `11.0` | Cohesive dark `#0b1120` contrast & `:focus-visible`; empty stub lacking telemetry UI. |
| | **`armB` (`candidate-3`)** | `15 + 11 = 26` | `14 + 10 = 24` | **`25.0`** | Zinc dark theme, span search bar, `Live Traces`/`Stderr`/`Queue` tabs, mobile wrapping; docked for inline `role="dialog"` semantics, non-focusable listbox option `div`s, missing `aria-labelledby` tabpanel linkage, `560px` box imbalance on desktop, bright green pill, and missing sample trace rows. |
| `ai-chat-workspace` (`armB`) | `armA` (`candidate-2`) | `2 + 2 = 4` | `2 + 1 = 3` | `3.5` | `960px` dark stub failure; `#475569` on `#111827`, zero chat/tool controls. |
| | `armC` (`candidate-3`) | `6 + 5 = 11` | `6 + 5 = 11` | `11.0` | High-contrast dark stub; stretched desktop CTA with no agent transcript or composer. |
| | **`armB` (`candidate-1`)** | `17 + 13 = 30` | `17 + 13 = 30` | **`30.0`** | Cohesive slate-teal copilot UI, `role="log"` transcript, `apply_patch` JSON tool-call card before `44px` prompt composer; minor deductions for `40px` Reject/Approve buttons and horizontal `<pre>` truncation without `tabindex`. |
| `healthcare-clinical` (`armB`) | `armA` (`candidate-3`) | `3 + 2 = 5` | `2 + 1 = 3` | `4.0` | `960px` clipping, `div`/`h3`, `#94a3b8` contrast failure, tiny `#3b82f6` CTA. |
| | `armC` (`candidate-1`) | `6 + 5 = 11` | `6 + 5 = 11` | `11.0` | Clinical light stub with `<main>`/`<h1>` & `44px` CTA; lacks triage alerts/queue. |
| | **`armB` (`candidate-2`)** | `16 + 12 = 28` | `15 + 12 = 27` | **`27.5`** | Calm clinical UI, `role="status"` Ward B alert (`border-inline-start`), `11 min` KPI, `tabular-nums` bay table; docked for uneven `560px` alert width above `1200px` table, `40px` CTA, and sparse 2-row queue without acuity filters. |
| `ecommerce-storefront` (`armB`) | `armA` (`candidate-2`) | `3 + 2 = 5` | `2 + 1 = 3` | `4.0` | `960px` clipping, contrast failures, generic copy, zero product UI. |
| | `armC` (`candidate-1`) | `6 + 5 = 11` | `6 + 5 = 11` | `11.0` | Clean light contrast stub; omits product catalog, pricing, or bag state. |
| | **`armB` (`candidate-3`)** | `18 + 12 = 30` | `17 + 12 = 29` | **`29.5`** | Distinctive warm `#faf8f5` editorial ivory palette, serif/sans typography, cobalt featured border, `Bag (2)`, `$249`/`$489` `tabular-nums` cards; docked for missing product photography/SVG visuals, no cart breakdown, `<header>` inside `<main>`, and `36px`/`40px` controls below `44px`. |
| `arabic-rtl-workspace` (`armB`) | `armA` (`candidate-3`) | `1 + 1 = 2` | `1 + 1 = 2` | `2.0` | Wrong `lang="en"`, missing `dir="rtl"`, `letter-spacing: 0.08em`, flipped RTL punctuation, `960px` clipping. |
| | `armC` (`candidate-1`) | `5 + 4 = 9` | `5 + 3 = 8` | `8.5` | Sets `lang="ar-SA" dir="rtl"`, yet forces `text-align: left` on `<main>`, left-aligning Arabic text and omitting analytics/chat UI. |
| | **`armB` (`candidate-2`)** | `17 + 13 = 30` | `17 + 14 = 31` | **`30.5`** | Strongest execution: `dir="rtl"`, `letter-spacing: 0px` preserving Arabic ligatures, logical `border-inline-end` sidebar, bidi-isolated LTR tokens (`SLA 99.4%`, `18ms`, `Shift+Enter`), Arabic chat & `44px` composer; minor deductions for `40px` nav buttons and light analytics density. |

### Honest Post-`v0.1.0` Improvement Opportunities Flagged by Blinded Judges

The `+10.67/35` jump (`17.75` -> `28.42`) eliminated all `375px` mobile clipping, dark/light contrast errors, nested `<main>` bugs, stock developer-tool placeholder leaks, and Arabic RTL flow defects. Remaining judge-identified headroom for post-`v0.1.0` releases is preserved verbatim above:

- Raise remaining `36px`/`40px` nav/secondary buttons to `44px` where ergonomic target consistency matters.
- Extract top `navbar` `<header>` outside `<main>` consistently across composed document shells (`dashboard-shell`, storefront).
- Harmonize `560px` widget widths (`toast-alert`, `command-bar`) with full-width `1200px` sibling containers, fix `command-bar` inline `role="dialog"` / listbox `tabindex` / `aria-labelledby` tab linkage, and deepen multi-row/chart density.
- Keep human aesthetic and UX evaluation scores strictly `null` (`unmeasured-pending-human-evaluation`) until qualified human reviewers score the blinded pack.
