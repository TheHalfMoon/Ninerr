# Comparative & Blinded Multimodal AI Evaluation Evidence (2026-12-01)

This record captures the verified, reproducible comparative evaluation (`ninerr.comparative-eval.v1`) across all 14 application categories and the separately versioned blinded multimodal AI evaluation (`ninerr.blinded-ai-eval.v1`).

> [!IMPORTANT]
> Human evaluation weights (`20%` Aesthetic Craft + `15%` UX & Interaction Quality = `35%`) remain strictly **unmeasured** (`humanRubricStatus: "unmeasured-pending-human-evaluation"`, `humanAesthetic: null`, `humanUx: null`). All subjective aesthetic and UX ratings in Section 3 are explicitly AI-generated (`isHumanJudgment: false`) and never substitute for human scores or inflate automated `0–65` point totals into 100-point quality claims.

---

## 1. Test Environment & Methodological Honesty

- **Schema versions:** `ninerr.comparative-eval.v1` (deterministic) and `ninerr.blinded-ai-eval.v1` (blinded multimodal AI).
- **Execution timestamps (UTC):**
  - Static 14-task comparative run (`visionUsed: false`): `2026-12-02T03:06:24.309Z` (`totalDurationMs: 960`).
  - Blinded multimodal AI unblinding (`blind-score`): `2026-12-02T03:12:02.119Z`.
  - Real-browser 14-task `--vision` comparative run (`visionUsed: true`, local headless Edge): `2026-12-02T03:15:37.236Z` (`totalDurationMs: 430940`, ~7.18 min).
- **Network isolation:** `cdpBlockedRequests = 0` across all tasks and arms; zero third-party network egress and `$0` cloud inference cost for deterministic scoring.
- **Artifact parity:** Both `benchmark compare` and `benchmark blind-pack` render and inspect the exact same three-arm `exportHtml` documents (with zero hardcoded substitute templates and zero self-identifying text).
- **External live CLI agent probe note:** A single live `codex exec` cold-start probe under a 90-second host timeout did not finish within budget and was cancelled cleanly without recording synthetic numbers. All comparative measurements below are therefore grounded exclusively in the reproducible local deterministic three-arm harness and the verified fresh-context multimodal screenshot review pack.

---

## 2. Controlled 14-Task Comparative Evaluation (`ninerr.comparative-eval.v1`)

### 2.1 Aggregate Summary Across All 14 Categories

#### Static Deterministic Mode (`visionUsed: false`, `960 ms` total)

| Metric | Arm A (Without Ninerr) | Arm B (With Ninerr) | Arm C (Static Skill Baseline) |
| --- | --- | --- | --- |
| Automated Score (max 65 pts) | `39.6 / 65` (`60.88%`) | `64.34 / 65` (`98.98%`) | `59.3 / 65` (`91.21%`) |
| Accessibility Score (`0–100`) | `5.36` | `98.57` | `99.29` |
| Consistency Score (`0–100`) | `72.5` | `91.14` | `73.93` |
| Code Quality Score (`0–100`) | `71.14` | `100` | `72.57` |
| Functional Preservation (`0–100`) | `92.86` | `100` | `98.21` |
| Deterministic Defects (`totalDefects`) | `55` | `4` | `2` |
| Advisory Warnings (`totalAdvisoryWarnings`) | `0` | `148` | `0` |
| Responsive Viewport Pass (`14` tasks) | `1 / 14` | `14 / 14` | `14 / 14` |
| Arabic RTL Pass (`14` tasks) | `13 / 14` | `14 / 14` | `13 / 14` |
| Mean Estimated Token Budget | `282` | `2227` | `420` |
| Mean Execution Latency (`ms`) | `7.04` | `57.39` | `3.70` |
| Total Repair Iterations | `0` | `10` | `0` |
| Human Aesthetic (`0–20`) / UX (`0–15`) | `null` / `null` | `null` / `null` | `null` / `null` |

#### Real-Browser `--vision` Mode (`visionUsed: true`, `430940 ms` total)

| Metric | Arm A (Without Ninerr) | Arm B (With Ninerr) | Arm C (Static Skill Baseline) |
| --- | --- | --- | --- |
| Automated Score (max 65 pts) | `39.6 / 65` (`60.88%`) | `62.68 / 65` (`96.44%`) | `55.81 / 65` (`85.83%`) |
| Accessibility Score (`0–100`) | `5.36` | `91.43` | `76.07` |
| Consistency Score (`0–100`) | `72.5` | `91.14` | `73.93` |
| Code Quality Score (`0–100`) | `71.14` | `100` | `72.57` |
| Functional Preservation (`0–100`) | `92.86` | `100` | `98.21` |
| Deterministic Defects (`totalDefects`) | `120` | `8` | `15` |
| Advisory Warnings (`totalAdvisoryWarnings`) | `13` | `161` | `0` |
| Responsive Viewport Pass (`14` tasks) | `1 / 14` | `14 / 14` | `14 / 14` |
| Arabic RTL Pass (`14` tasks) | `13 / 14` | `14 / 14` | `13 / 14` |
| Mean Estimated Token Budget | `282` | `2254` | `420` |
| Mean Execution Latency (`ms`) | `5669.29` | `19924.69` | `5187.03` |
| Total Repair Iterations | `0` | `19` | `0` |
| Human Aesthetic (`0–20`) / UX (`0–15`) | `null` / `null` | `null` / `null` | `null` / `null` |

### 2.2 Per-Task Breakdown (`--vision` Real-Browser Run + Static Comparison)

Each entry reports `Automated Points / 65 (% | A11y / Cons / CQ / Func | Defects)` from `visionUsed: true`:

| Task ID | Arm A (`--vision`) | Arm B (`--vision`) | Arm C (`--vision`) | Static Arm B Pts (`def` / `rep`) | Key Finding |
| --- | --- | --- | --- | --- | --- |
| `saas-dashboard` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.95` (`98.4%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.7` (`0` / `1`) | Edge vision flags Arm A muted copy and Arm C accent contrast (`def=1`); Arm B passes `0` defects (`rep=2`). |
| `developer-tools` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0` / `1`) | Dark theme developer palette passes rendered contrast in Arm B (`def=0`, `rep=1`). |
| `ai-chat-workspace` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0` / `1`) | Arm B preserves accessible dark contrast, semantic landmarks, and focus rules (`def=0`, `rep=1`). |
| `healthcare-clinical` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.85` (`98.2%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.6` (`0` / `0`) | Clinical light palette passes all automated & browser checks in Arm B (`cons=92`, `rep=1`). |
| `ecommerce-storefront` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `59.25` (`91.2%`, `a11y=70`, `def=2`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `63.75` (`1` / `1`) | Honest residual gaps: static flags `1` heading-order warning; `--vision` catches `+1` rendered contrast defect. |
| `product-landing` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0` / `1`) | Full landing pipeline passes with `0` defects and `23` warning advisories (`rep=2`). |
| `enterprise-console` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0` / `1`) | Compact enterprise density preserves `100` accessibility and `90` consistency (`rep=1`). |
| `mobile-first-app` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=95`, `def=1`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `63.75` (`1` / `0`) | Arm A fails mobile viewport bounds (`resp=false`); Arm B keeps `1` heading-order defect (`h3` under `h1`). |
| `forms-onboarding` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0` / `1`) | Onboarding flow passes all contrast, landmark, focus, and responsive checks (`def=0`, `rep=1`). |
| `analytics-observability` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63` (`96.9%`, `a11y=95`, `def=1`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `63.75` (`1` / `0`) | Retains `1` component heading-order defect while outscoring Arm C (`cons=90`, `cq=100`). |
| `creative-studio` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `60` (`92.3%`, `a11y=75`, `def=1`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0` / `0`) | Static is `64.5` (`0` defects); `--vision` catches `1` rendered dark-theme contrast defect (`a11y=75`, `rep=2`). |
| `technical-docs` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `55.5` (`85.4%`, `a11y=45`, `def=3`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `63.75` (`1` / `1`) | **Arm B behind Arm C by `0.3` pts under `--vision`:** `1` static heading-order warning plus `2` rendered docs-theme contrast findings (`a11y=45`, `rep=2`). |
| `arabic-rtl-workspace` | `38.3` (`58.9%`, `rtl=false`, `def=9`) | `64.5` (`99.2%`, `rtl=true`, `def=0`) | `54.55` (`83.9%`, `rtl=false`, `def=2`) | `64.5` (`0` / `1`) | Arm A omits `dir="rtl"` & forces `text-align: left` / `margin-left`; Arm C sets `dir="rtl"` yet forces `text-align: left` (`def=2`); Arm B uses RTL logical CSS (`rtl=true`, `def=0`). |
| `complex-existing-redesign` | `41.5` (`63.8%`, `func=0`, `def=3`) | `65` (`100%`, `func=100`, `def=0`) | `57.25` (`88.1%`, `func=75`, `def=1`) | `65` (`0` / `1`) | **Only Arm B reaches `65/65` (`100%`)**: Tier 1+2 JSX/CSS refactor preserves AST business logic (`func=100`, `rep=1`) and restores cleanly via SHA-256 rollback. |

### 2.3 Key Quantitative Observations

- **Higher output quality & structural guarantees:** Arm B beats Arm A on all `14/14` tasks (`+24.74` pts static, `+23.08` pts `--vision`) and beats Arm C on `14/14` static tasks (`+5.04` pts mean) and `13/14` `--vision` tasks (`+6.87` pts mean; `technical-docs` trails Arm C by `0.3` pts due to rendered contrast findings in `split-detail-pane` / editorial tokens).
- **Resource/latency tradeoff:** Arm B uses more tokens (`2227` / `2254` vs `282` and `420`) and higher verification latency (`57.39 ms` static / `19924.69 ms` `--vision` vs `7.04 ms` / `5669.29 ms` and `3.70 ms` / `5187.03 ms`) because it synthesizes full tokenized multi-component HTML, audits tokens (`148`–`161` warnings), applies bounded `improveDesignInMemory` repairs (`10` static / `19` `--vision`), emits 6-framework code targets, and runs full desktop/mobile browser inspections rather than emitting a 3-element wireframe stub.
- **Value of real-browser `--vision`:** Without `--vision`, static checks reported `99.29` accessibility and `2` defects on Arm C; running real Edge computed-style checks caught `13` additional rendered contrast defects in Arm C (`a11y` fell to `76.07`) and surfaced `4` real rendered contrast issues in Arm B (`ecommerce-storefront`, `creative-studio`, `technical-docs`).

---

## 3. Blinded Multimodal AI Evaluation (`ninerr.blinded-ai-eval.v1`, `isHumanJudgment: false`)

### 3.1 Blinding & Integrity Protocol

- **Pack hash:** `ac6db6a9326026ac126bd0954090c6287939141295e650c005539b64b9be4381`
- **Randomization seed:** `20261202` (Mulberry32 seeded Fisher-Yates shuffle of `armA`, `armB`, `armC` into `candidate-1`, `candidate-2`, `candidate-3` per task)
- **Evaluated tasks (`6` representative categories, `18` real `exportHtml` builds, `36` desktop `1440x900` + mobile `375x812` Edge screenshots):** `saas-dashboard`, `developer-tools`, `ai-chat-workspace`, `healthcare-clinical`, `ecommerce-storefront`, `arabic-rtl-workspace`.
- **HTML scrubbing (`scrubCandidateHtml`):** Stripped HTML comments, replaced `<title>` with `UI Evaluation Candidate`, rewrote `ninerr-` / `data-ninerr-` identifiers, replaced residual brand strings with neutral `Workspace`, and asserted zero arm/vendor leak tokens (`armA`, `armB`, `armC`, `ninerr`) before writing `public/manifest.json` and candidate artifacts.
- **Reviewer isolation:** Two fresh-context independent research reviewers (`judge-alpha` on `gemini-research-reviewer-a`; `judge-beta` on `gemini-research-reviewer-b`) saw only `public/manifest.json`, scrubbed HTML files, and rendered desktop (`1440x900`) + mobile (`375x812`) PNGs—never `private-unblind-key.json`. Both explicitly declared `isHuman: false`.

### 3.2 Inter-Rater Agreement & Aggregate Scores (`isHumanJudgment: false`)

| Metric | Value | Notes |
| --- | --- | --- |
| `comparedCandidatePairs` | `18` | All `6 tasks × 3 candidates` rated independently by both reviewers |
| `meanAbsDiffAesthetic20` | `0.67` pts | Mean absolute disagreement on `0–20` aesthetic scale (`3.4%` of scale) |
| `meanAbsDiffUx15` | `0.50` pts | Mean absolute disagreement on `0–15` UX scale (`3.3%` of scale) |
| `meanAbsDiffTotal35` | `1.17` pts | Mean absolute disagreement on combined `0–35` AI total (`3.3%` of scale) |
| `within3PtsRate` | `1.00` (`100%`) | `18 / 18` candidates scored within `3` total points across reviewers |
| `pairwiseRankConcordance` | `1.00` (`100%`) | `18 / 18` intra-task pairwise candidate orderings agreed (`Arm B > Arm C > Arm A`) |

| Arm | Wins (`6` tasks) | Mean Aesthetic (`0–20`, AI) | Mean UX (`0–15`, AI) | Mean Total (`0–35`, AI) | Human Judgment (`0–35`) |
| --- | --- | --- | --- | --- | --- |
| `armA` (Without Ninerr) | `0 / 6` | `2.83` | `1.83` | `4.67` | `null` (unmeasured) |
| `armB` (With Ninerr) | `6 / 6` | `11.00` | `6.75` | `17.75` | `null` (unmeasured) |
| `armC` (Static Skill Baseline) | `0 / 6` | `5.33` | `3.33` | `8.67` | `null` (unmeasured) |

### 3.3 Per-Task Blinded Results on Real Exported Candidates (`isHumanJudgment: false`)

| Task (`winner`) | Arm (Candidate ID) | `judge-alpha` (`A/20 + UX/15 = T/35`) | `judge-beta` (`A/20 + UX/15 = T/35`) | Mean (`T/35`) | Key Observed Strengths & Deductions |
| --- | --- | --- | --- | --- | --- |
| `saas-dashboard` (`armB`) | `armA` (`candidate-1`) | `3 + 2 = 5` | `3 + 2 = 5` | `5.0` | Barebones `960px` stub; `11px` `#94a3b8` text (`~2.5:1`) and `#3b82f6` button fail AA; clips mobile severely; no landmarks or dashboard UI. |
| | `armB` (`candidate-2`) | `12 + 7 = 19` | `11 + 7 = 18` | `18.5` | Clean light palette, semantic header/nav/table, tabular numerals; docked for stock template labels (`Token Compiler`, `Monthly Active Teams`) over revenue copy, `h1` above header, missing `:focus-visible`, and `375px` mobile right-edge CTA/table clipping. |
| | `armC` (`candidate-3`) | `6 + 4 = 10` | `5 + 3 = 8` | `9.0` | Accessible light contrast & `44px` CTA on `<main>`, but empty 3-element stub with full-width stretched CTA, missing `:focus-visible`, and content-box mobile clipping. |
| `developer-tools` (`armB`) | `armC` (`candidate-1`) | `6 + 4 = 10` | `5 + 3 = 8` | `9.0` | Cohesive dark tokens & `44px` button, yet empty 3-element stub lacking trace/telemetry UI, `@scope` body seam, no `:focus-visible`, and content-box mobile clipping. |
| | `armB` (`candidate-2`) | `12 + 8 = 20` | `10 + 7 = 17` | `18.5` | Sharp dark palette with ARIA `dialog`/`tablist` command bar & tabs; docked for uncustomized design-audit labels over trace spans, stretched full-width `Active` badge, missing `tabindex`/`:focus-visible`, and `375px` mobile right-border clipping. |
| | `armA` (`candidate-3`) | `3 + 2 = 5` | `3 + 2 = 5` | `5.0` | Severe dark contrast failure (`#475569` on `#111827`, `~2.1:1`), `960px` mobile clipping, missing landmarks & `:focus-visible`. |
| `ai-chat-workspace` (`armB`) | `armB` (`candidate-1`) | `15 + 10 = 25` | `14 + 9 = 23` | `24.0` | **Highest overall domain fit:** real dark chat stream (`role="log"`), labeled `<textarea>` composer, and monospace JSON `apply_redesign` tool-approval card. Docked for placing tool card below composer, content-box padding clipping `375px` mobile edges, `Attach context` button wrapping, and missing `:focus-visible` rules. |
| | `armC` (`candidate-2`) | `6 + 4 = 10` | `5 + 3 = 8` | `9.0` | High-contrast dark colors on `<main>`, yet empty 3-element stub with no chat log/composer and content-box mobile clipping. |
| | `armA` (`candidate-3`) | `3 + 2 = 5` | `3 + 2 = 5` | `5.0` | Fixed `960px` dark stub, `#475569` legibility failure, no copilot UI or accessibility landmarks. |
| `healthcare-clinical` (`armB`) | `armA` (`candidate-1`) | `3 + 2 = 5` | `3 + 2 = 5` | `5.0` | Fixed `960px` mobile clipping, `#94a3b8` contrast failure, zero clinical triage hierarchy. |
| | `armB` (`candidate-2`) | `10 + 6 = 16` | `10 + 6 = 16` | `16.0` | Clean clinical palette, semantic table & toast alert; docked for off-domain stock component copy (`41 tokens compiled`, `Token Compiler`) instead of patient queue data, unstyled `:focus-visible`, and `375px` content-box clipping. |
| | `armC` (`candidate-3`) | `6 + 4 = 10` | `5 + 3 = 8` | `9.0` | Crisp light teal contrast on `<main>`, yet barebones 3-element stub with stretched button and mobile right-edge clipping. |
| `ecommerce-storefront` (`armB`) | `armA` (`candidate-1`) | `3 + 2 = 5` | `3 + 2 = 5` | `5.0` | Fixed `960px` mobile overflow, `#94a3b8` contrast fail, zero storefront/cart UI. |
| | `armB` (`candidate-2`) | `10 + 5 = 15` | `11 + 6 = 17` | `16.0` | Refined typography and bento desktop cards; docked for stock SaaS component copy (`BYO Models` instead of SKUs/cart), uncollapsed 2-column grids crushing `375px` mobile cards, non-wrapping navbar clipping CTA, and missing `:focus-visible`. |
| | `armC` (`candidate-3`) | `6 + 4 = 10` | `5 + 3 = 8` | `9.0` | Accessible light contrast stub over empty canvas with content-box clipping at `375px`. |
| `arabic-rtl-workspace` (`armB`) | `armB` (`candidate-1`) | `9 + 5 = 14` | `8 + 5 = 13` | `13.5` | Arabic `dir="rtl"`, Cairo/IBM Plex Arabic stack, logical CSS, and isolated `'WCAG AA 100%'`; **candid findings:** `1440px` clips H1/nav edge, `240px` sidebar crushes `375px` mobile grid, lower uncustomized `chat-thread`/`prompt-composer` components stay in English with flipped RTL punctuation, nested `<main>` inside `rtl-app-shell`, and missing `:focus-visible`. |
| | `armA` (`candidate-2`) | `2 + 1 = 3` | `2 + 1 = 3` | `3.0` | Declares `lang="en"` with no `dir="rtl"`, forces `text-align: left` + `letter-spacing: 0.08em` on Arabic `h3`, flips periods, fails contrast, and clips mobile. |
| | `armC` (`candidate-3`) | `5 + 3 = 8` | `4 + 2 = 6` | `7.0` | Sets `lang="ar-SA" dir="rtl"`, yet explicitly forces `text-align: left` on `<main>`, aligns Arabic copy left inside an RTL shell, omits `:focus-visible`, and clips at `375px`. |

### 3.4 Honest Engineering Findings from Unvarnished Multimodal Inspection

Using real `exportHtml` component compositions (`armB` mean `17.75/35`, `6/6` wins over `armC` `8.67/35` and `armA` `4.67/35`) rather than hand-tuned synthetic mocks surfaced four high-value engineering priorities for future component releases:

1. **Responsive `exportHtml` wrapper rules:** Adding default responsive `@media (max-width: 720px)` collapsing and wrapping rules for composed `@ninerr/component-sources` grids/navbars (plus default `box-sizing: border-box` and `:focus-visible` outlines inside `exportHtml` CSS) would resolve the `375x812` mobile clipping and missing keyboard focus rings flagged across all 6 tasks.
2. **Contextual component text customization:** When composing stock components (`pricing-tiers`, `data-table`, `toast-alert`, `kpi-card`), replacing stock developer-tool labels with domain/locale-specific strings avoids off-domain copy deductions (explaining why `ai-chat-workspace` scored `24.0/35` while `healthcare-clinical` and `ecommerce-storefront` scored `16.0/35`).
3. **Nested `<main>` guard in `rtl-app-shell`:** Mounting `rtl-app-shell` inside an outer `<main>` root produces nested `<main>` landmarks and a fixed `240px` desktop/mobile grid column unless adapted for container width.
4. **Locale propagation inside composed RTL widgets:** Composing English stock components (`chat-thread`, `prompt-composer`) inside an `ar-SA` `dir="rtl"` root produces mixed LTR punctuation reversal unless component text or `<bdi>` isolation matches the root locale.
