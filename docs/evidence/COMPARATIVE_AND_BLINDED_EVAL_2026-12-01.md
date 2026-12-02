# Comparative & Blinded Multimodal AI Evaluation Evidence (2026-12-01)

This record captures the verified, reproducible comparative evaluation (`ninerr.comparative-eval.v1`) across all 14 application categories and the separately versioned blinded multimodal AI evaluation (`ninerr.blinded-ai-eval.v1`).

> [!IMPORTANT]
> Human evaluation weights (`20%` Aesthetic Craft + `15%` UX & Interaction Quality = `35%`) remain strictly **unmeasured** (`humanRubricStatus: "unmeasured-pending-human-evaluation"`, `humanAesthetic: null`, `humanUx: null`). All subjective aesthetic and UX ratings in Section 3 are explicitly AI-generated (`isHumanJudgment: false`) and never substitute for human scores or inflate automated `0–65` point totals into 100-point quality claims.

---

## 1. Test Environment & Methodological Honesty

- **Schema versions:** `ninerr.comparative-eval.v1` (deterministic) and `ninerr.blinded-ai-eval.v1` (blinded multimodal AI).
- **Execution timestamps (UTC):**
  - Static 14-task comparative run (`visionUsed: false`): `2026-12-02T02:42:36.608Z` (`totalDurationMs: 760.1`).
  - Blinded multimodal AI unblinding (`blind-score`): `2026-12-02T02:47:21.114Z`.
  - Real-browser 14-task `--vision` comparative run (`visionUsed: true`, local headless Edge): `2026-12-02T02:50:06.285Z` (`totalDurationMs: 448395.2`, ~7.47 min).
- **Network isolation:** `cdpBlockedRequests = 0` across all tasks and arms; zero third-party network egress and `$0` cloud inference cost for deterministic scoring.
- **External live CLI agent probe note:** A single live `codex exec` cold-start probe under a 90-second host timeout did not finish within budget and was cancelled cleanly without recording synthetic numbers. All comparative measurements below are therefore grounded exclusively in the reproducible local deterministic three-arm harness and the verified fresh-context multimodal screenshot review pack.

---

## 2. Controlled 14-Task Comparative Evaluation (`ninerr.comparative-eval.v1`)

### 2.1 Aggregate Summary Across All 14 Categories

#### Static Deterministic Mode (`visionUsed: false`, `760.1 ms` total)

| Metric | Arm A (Without Ninerr) | Arm B (With Ninerr) | Arm C (Static Skill Baseline) |
| --- | --- | --- | --- |
| Automated Score (max 65 pts) | `39.6 / 65` (`60.88%`) | `64.34 / 65` (`98.98%`) | `59.3 / 65` (`91.21%`) |
| Accessibility Score (`0–100`) | `5.36` | `98.57` | `99.29` |
| Consistency Score (`0–100`) | `72.5` | `91.14` | `73.93` |
| Code Quality Score (`0–100`) | `71.14` | `100` | `72.57` |
| Functional Preservation (`0–100`) | `92.86` | `100` | `98.21` |
| Deterministic Defects (`totalDefects`) | `55` | `4` | `1` |
| Advisory Warnings (`totalAdvisoryWarnings`) | `0` | `148` | `0` |
| Responsive Viewport Pass (`14` tasks) | `1 / 14` | `14 / 14` | `14 / 14` |
| Arabic RTL Pass (`14` tasks) | `13 / 14` | `14 / 14` | `13 / 14` |
| Mean Estimated Token Budget | `283` | `2205` | `395` |
| Mean Execution Latency (`ms`) | `4.12` | `47.1` | `2.59` |
| Repair Iterations | `0` | `1` | `0` |
| Human Aesthetic (`0–20`) / UX (`0–15`) | `null` / `null` | `null` / `null` | `null` / `null` |

#### Real-Browser `--vision` Mode (`visionUsed: true`, `448395.2 ms` total)

| Metric | Arm A (Without Ninerr) | Arm B (With Ninerr) | Arm C (Static Skill Baseline) |
| --- | --- | --- | --- |
| Automated Score (max 65 pts) | `39.6 / 65` (`60.88%`) | `62.63 / 65` (`96.36%`) | `55.81 / 65` (`85.83%`) |
| Accessibility Score (`0–100`) | `5.36` | `91.43` | `76.07` |
| Consistency Score (`0–100`) | `72.5` | `91.14` | `73.93` |
| Code Quality Score (`0–100`) | `71.14` | `100` | `72.57` |
| Functional Preservation (`0–100`) | `92.86` | `100` | `98.21` |
| Deterministic Defects (`totalDefects`) | `120` | `8` | `14` |
| Advisory Warnings (`totalAdvisoryWarnings`) | `13` | `161` | `0` |
| Responsive Viewport Pass (`14` tasks) | `1 / 14` | `14 / 14` | `14 / 14` |
| Arabic RTL Pass (`14` tasks) | `13 / 14` | `14 / 14` | `13 / 14` |
| Mean Estimated Token Budget | `283` | `2232` | `395` |
| Mean Execution Latency (`ms`) | `6139.74` | `18918.99` | `6968.99` |
| Repair Iterations | `0` | `1` | `0` |
| Human Aesthetic (`0–20`) / UX (`0–15`) | `null` / `null` | `null` / `null` | `null` / `null` |

### 2.2 Per-Task Breakdown (`--vision` Real-Browser Run + Static Comparison)

Each entry reports `Automated Points / 65 (% | A11y / Cons / CQ / Func | Defects)` from `visionUsed: true`:

| Task ID | Arm A (`--vision`) | Arm B (`--vision`) | Arm C (`--vision`) | Static Arm B Pts (`def`) | Key Finding |
| --- | --- | --- | --- | --- | --- |
| `saas-dashboard` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.95` (`98.4%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.7` (`0`) | Edge vision flags Arm A muted `#9ca3af` and Arm C accent contrast (`def=1`); Arm B passes `0` defects. |
| `developer-tools` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0`) | Dark theme developer palette passes rendered contrast in Arm B (`def=0`). |
| `ai-chat-workspace` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0`) | Arm B preserves accessible dark contrast, semantic landmarks, and focus rules (`def=0`). |
| `healthcare-clinical` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.85` (`98.2%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.6` (`0`) | Clinical light palette passes all automated & browser checks in Arm B (`cons=92`). |
| `ecommerce-storefront` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `59.25` (`91.2%`, `a11y=70`, `def=2`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `63.75` (`1`) | Honest residual gaps: static flags `1` heading-order warning; `--vision` catches `+1` rendered contrast defect. |
| `product-landing` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0`) | Full landing pipeline passes with `0` defects and `23` heuristic improvement advisories. |
| `enterprise-console` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0`) | Compact enterprise density preserves `100` accessibility and `90` consistency. |
| `mobile-first-app` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63` (`96.9%`, `a11y=95`, `def=1`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `63.75` (`1`) | Arm A fails mobile viewport bounds (`resp=false`); Arm B keeps `1` heading-order defect (`h3` under `h1`). |
| `forms-onboarding` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=100`, `def=0`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0`) | Onboarding flow passes all contrast, landmark, focus, and responsive checks (`def=0`). |
| `analytics-observability` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `63.75` (`98.1%`, `a11y=95`, `def=1`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `63.75` (`1`) | Retains `1` component heading-order defect while outscoring Arm C (`cons=90`, `cq=100`). |
| `creative-studio` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `60` (`92.3%`, `a11y=75`, `def=1`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `64.5` (`0`) | Static is `64.5` (`0` defects); `--vision` catches `1` rendered dark-theme contrast defect (`a11y=75`). |
| `technical-docs` | `39.55` (`60.8%`, `a11y=0`, `def=9`) | `55.5` (`85.4%`, `a11y=45`, `def=3`) | `55.8` (`85.8%`, `a11y=75`, `def=1`) | `63.75` (`1`) | **Arm B behind Arm C by `0.3` pts under `--vision`:** `1` static heading-order warning plus `2` rendered docs-theme contrast findings (`a11y=45`). |
| `arabic-rtl-workspace` | `38.3` (`58.9%`, `rtl=false`, `def=9`) | `63.75` (`98.1%`, `rtl=true`, `def=0`) | `54.55` (`83.9%`, `rtl=false`, `def=1`) | `64.5` (`0`) | Arm A omits `dir="rtl"` & uses `margin-left`; Arm C leaves physical rules (`rtl=false`); Arm B uses RTL logical CSS & Arabic stack (`rtl=true`). |
| `complex-existing-redesign` | `41.5` (`63.8%`, `func=0`, `def=3`) | `65` (`100%`, `func=100`, `def=0`) | `57.25` (`88.1%`, `func=75`, `def=1`) | `65` (`0`) | **Only Arm B reaches `65/65` (`100%`)**: Tier 1+2 JSX/CSS refactor preserves AST business logic (`func=100`, `repairs=1`) and restores cleanly via SHA-256 rollback. |

### 2.3 Key Quantitative Observations

- **Higher output quality & structural guarantees:** Arm B beats Arm A on all `14/14` tasks (`+24.74` pts static, `+23.03` pts `--vision`) and beats Arm C on `14/14` static tasks (`+5.04` pts mean) and `13/14` `--vision` tasks (`+6.82` pts mean; `technical-docs` trails Arm C by `0.3` pts due to rendered contrast warnings in `split-detail-pane` / editorial tokens).
- **Resource/latency tradeoff:** Arm B uses more tokens (`2205` / `2232` vs `283` and `395`) and higher verification latency (`47.1 ms` static / `18918.99 ms` `--vision` vs `4.12 ms` / `6139.74 ms` and `2.59 ms` / `6968.99 ms`) because it synthesizes full tokenized multi-component HTML, audits tokens (`148`–`161` design-improvement advisories), emits 6-framework code targets, and runs full desktop/mobile browser inspections rather than emitting a sparse 3-card wireframe.
- **Value of real-browser `--vision`:** Without `--vision`, static checks reported `99.29` accessibility and `1` defect on Arm C; running real Edge computed-style checks caught `13` additional rendered contrast defects in Arm C (`a11y` fell to `76.07`) and surfaced `4` real rendered contrast issues in Arm B (`ecommerce-storefront`, `creative-studio`, `technical-docs`) that remain clear, actionable targets for future contrast hardening.

---

## 3. Blinded Multimodal AI Evaluation (`ninerr.blinded-ai-eval.v1`, `isHumanJudgment: false`)

### 3.1 Blinding & Integrity Protocol

- **Pack hash:** `c08381f7593a0959da5920455790d1ada3e07290811437b44288257b867a16a6`
- **Randomization seed:** `20261202` (Mulberry32 seeded Fisher-Yates shuffle of `armA`, `armB`, `armC` into `candidate-1`, `candidate-2`, `candidate-3` per task)
- **Evaluated tasks (`6` representative categories, `18` candidate builds, `36` desktop+mobile Edge screenshots):** `saas-dashboard`, `developer-tools`, `ai-chat-workspace`, `healthcare-clinical`, `ecommerce-storefront`, `arabic-rtl-workspace`.
- **HTML scrubbing (`scrubCandidateHtml`):** Stripped HTML comments, replaced `<title>` with `UI Evaluation Candidate`, rewrote `ninerr-` / `data-ninerr-` identifiers, and asserted zero arm/vendor leak tokens (`armA`, `armB`, `armC`, `ninerr`) before writing `public/` artifacts.
- **Reviewer isolation:** Two fresh-context independent research reviewers (`judge-alpha` on `gemini-research-reviewer-a`; `judge-beta` on `gemini-research-reviewer-b`) saw only `public/manifest.json`, scrubbed HTML files, and rendered desktop (`1440x900`) + mobile (`390x844`) PNGs—never `private-unblind-key.json`. Both explicitly declared `isHuman: false`.

### 3.2 Inter-Rater Agreement & Aggregate Scores (`isHumanJudgment: false`)

| Metric | Value | Notes |
| --- | --- | --- |
| `comparedCandidatePairs` | `18` | All `6 tasks × 3 candidates` rated independently by both reviewers |
| `meanAbsDiffAesthetic20` | `1.72` pts | Mean absolute disagreement on `0–20` aesthetic scale (`8.6%` of scale) |
| `meanAbsDiffUx15` | `1.00` pt | Mean absolute disagreement on `0–15` UX scale (`6.7%` of scale) |
| `meanAbsDiffTotal35` | `2.39` pts | Mean absolute disagreement on combined `0–35` AI total (`6.8%` of scale) |
| `within3PtsRate` | `0.722` (`72.2%`) | `13 / 18` candidates scored within `3` total points across reviewers |
| `pairwiseRankConcordance` | `1.0` (`100%`) | `18 / 18` intra-task pairwise candidate orderings agreed (`Arm B > Arm C > Arm A`) |

| Arm | Wins (`6` tasks) | Mean Aesthetic (`0–20`, AI) | Mean UX (`0–15`, AI) | Mean Total (`0–35`, AI) | Human Judgment (`0–35`) |
| --- | --- | --- | --- | --- | --- |
| `armA` (Without Ninerr) | `0 / 6` | `4.00` | `2.58` | `6.58` | `null` (unmeasured) |
| `armB` (With Ninerr) | `6 / 6` | `15.25` | `11.92` | `27.17` | `null` (unmeasured) |
| `armC` (Static Skill Baseline) | `0 / 6` | `10.33` | `7.67` | `18.00` | `null` (unmeasured) |

### 3.3 Per-Task Blinded Results & Candid Multimodal Critique (`isHumanJudgment: false`)

| Task (`winner`) | Arm (Candidate ID) | `judge-alpha` (`A/20 + UX/15 = T/35`) | `judge-beta` (`A/20 + UX/15 = T/35`) | Mean (`T/35`) | Key Observed Strengths & Deductions |
| --- | --- | --- | --- | --- | --- |
| `saas-dashboard` (`armB`) | `armA` (`candidate-1`) | `5 + 3 = 8` | `4 + 3 = 7` | `7.5` | Fixed `920px` box clips mobile viewport; `#9ca3af` contrast fails WCAG; undersized Submit button. |
| | `armB` (`candidate-2`) | `17 + 14 = 31` | `15 + 12 = 27` | `29.0` | Crisp slate/teal palette, 28px KPI hierarchy, `44px+` buttons, clean stacking; docked for generic meta-eval labels (`Design Consistency`) instead of revenue KPIs. |
| | `armC` (`candidate-3`) | `12 + 9 = 21` | `9 + 7 = 16` | `18.5` | Accessible light tokens & responsive stacking, but sparse 3-card strip above large whitespace, mismatched telemetry text, missing `:focus-visible`, cramped 2-line mobile button. |
| `developer-tools` (`armB`) | `armC` (`candidate-1`) | `13 + 9 = 22` | `10 + 8 = 18` | `20.0` | Cohesive dark `#0b1120/#38bdf8` palette & partial telemetry fit; lacks trace depth, monospace formatting, and `:focus-visible`. |
| | `armB` (`candidate-2`) | `17 + 14 = 31` | `15 + 12 = 27` | `29.0` | Tuned dark palette, `6px` corners, tight `16px` padding, `44px+` targets & focus rings; minor deduction for meta-copy over live CLI traces. |
| | `armA` (`candidate-3`) | `4 + 2 = 6` | `3 + 3 = 6` | `6.0` | Dark `#4b5563` text on `#111827/#1f2937` nearly illegible; harsh `#d1d5db` border and mobile clipping. |
| `ai-chat-workspace` (`armB`) | `armB` (`candidate-1`) | `16 + 12 = 28` | `14 + 11 = 25` | `26.5` | Polished dark hierarchy, accessible contrast, and zero-overflow mobile wrap; penalized on domain fit (`-4` UX pts vs dashboard) because template omits chat thread, prompt composer, and tool-call stream. |
| | `armC` (`candidate-2`) | `11 + 8 = 19` | `9 + 7 = 16` | `17.5` | Accessible dark tokens, ~80% empty canvas, no agent studio affordances or `:focus-visible`. |
| | `armA` (`candidate-3`) | `4 + 2 = 6` | `3 + 3 = 6` | `6.0` | Fixed `920px` overflow, `#4b5563` contrast failure on dark boxes, jarring `#d1d5db` outer frame. |
| `healthcare-clinical` (`armB`) | `armA` (`candidate-1`) | `5 + 3 = 8` | `4 + 3 = 7` | `7.5` | Fixed `920px` mobile clipping, weak `#9ca3af/#6b7280` clinical contrast, zero triage structure. |
| | `armB` (`candidate-2`) | `16 + 13 = 29` | `15 + 12 = 27` | `28.0` | Calm clinical slate/teal contrast, pill status badges, clean single-column mobile collapse; moderate deduction for generic meta-copy rather than patient acuity fields. |
| | `armC` (`candidate-3`) | `11 + 8 = 19` | `9 + 7 = 16` | `17.5` | Clean light contrast but unrelated DevOps metrics (`142 ms`, `38 verified routes`) and squeezed mobile header. |
| `ecommerce-storefront` (`armB`) | `armA` (`candidate-1`) | `5 + 3 = 8` | `4 + 3 = 7` | `7.5` | Mobile horizontal clipping, low-contrast `#9ca3af` copy, no product cards or cart UI. |
| | `armB` (`candidate-2`) | `15 + 11 = 26` | `14 + 11 = 25` | `25.5` | Soft `14px` radii, airy `24px` padding, accessible focus rings, smooth wrapping; substantial domain-fit deduction (`25.5` vs `29.0`) because workflow renders KPI cards instead of product cards, pricing, and cart actions. |
| | `armC` (`candidate-3`) | `11 + 8 = 19` | `9 + 7 = 16` | `17.5` | Sparse latency strip over whitespace, no `:focus-visible`, cramped 2-line mobile button. |
| `arabic-rtl-workspace` (`armB`) | `armB` (`candidate-1`) | `15 + 11 = 26` | `14 + 10 = 24` | `25.0` | Strong Arabic RTL foundation (`lang="ar-SA"`, `dir="rtl"`, Cairo/IBM Plex font stack, `0px` eyebrow letter-spacing, logical CSS, clean right-aligned mobile layout). **Candid visual findings:** desktop viewport screenshot clips the rightmost RTL edge out of frame, and un-isolated bidi strings (`+4.2%`, `0 errors`) render reversed without `<bdi>`/`dir="ltr"` isolation. |
| | `armA` (`candidate-2`) | `4 + 1 = 5` | `3 + 2 = 5` | `5.0` | Omits `dir="rtl"`, hardcodes `text-align: left` + `margin-left: 16px`, Arial fallback, fixed `920px` clipping. |
| | `armC` (`candidate-3`) | `12 + 8 = 20` | `8 + 6 = 14` | `17.0` | Sets `dir="rtl"` with Arabic copy, but shares desktop right-edge screenshot clipping, reverses `142 ms` bidi text, lacks `:focus-visible`, and crowds the mobile header button. |

### 3.4 Honest Actionable Gaps Surfaced by Blinded AI Evaluation

1. **Workflow composition specificity:** Generic KPI/table workflow scaffolding scores high on token harmony, contrast, and responsive mechanics (`28–29/35` on SaaS/developer/clinical dashboards), yet receives deliberate UX & domain-fit deductions (`25.5–26.5/35`) on specialized categories (`ai-chat-workspace`, `ecommerce-storefront`) where dedicated domain components (`chat-thread`, `prompt-composer`, catalog/cart layouts) are preferable to dashboard KPI cards.
2. **RTL bidi & desktop screenshot framing:** While Arm B passes all automated RTL checks (`rtlPass: true`), multimodal inspection caught two genuine UX issues for future polish: mixed-direction inline numeric tokens (`+4.2%`) need explicit `<bdi>`/`dir="ltr"` isolation inside Arabic sentences, and desktop full-page RTL capture alignment in headless Edge warrants scroll/origin verification so the right gutter is never clipped.
