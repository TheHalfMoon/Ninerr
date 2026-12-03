# Ninerr Comparative & Blinded Multimodal Evaluation

Ninerr evaluates competitive quality and design-system reliability through two strictly separated protocols:

1. **Controlled 14-Task Comparative Benchmark (`ninerr.comparative-eval.v1`)** — deterministic, zero-egress evaluation across 14 realistic application categories comparing **Arm A** (unassisted agent HTML/CSS), **Arm B** (agent with Ninerr workflows, components, tokens, critique repair, 6-framework adapters, and AST invariance gates), and **Arm C** (a static prompt-guideline baseline using semantic CSS variables and a basic responsive grid).
2. **Separately Versioned Blinded Multimodal AI Evaluation (`ninerr.blinded-ai-eval.v1`)** — order-randomized, scrubbed actual three-arm HTML exports plus desktop (`1440x900`) and mobile (`375x812`) rendered screenshots scored independently on aesthetics (`0–20`) and UX (`0–15`) by multiple fresh-context multimodal AI reviewers, with inter-rater agreement metrics and explicit `isHumanJudgment: false` labeling.

> [!IMPORTANT]
> Automated scores (`65` max weighted points in `ninerr benchmark run` and `ninerr benchmark compare`) NEVER fill the remaining `35%` human evaluation weights (`20%` Aesthetics + `15%` UX). Human rubric fields remain `null` (`"unmeasured-pending-human-evaluation"`) until real human evaluators score blinded artifacts. AI blinded evaluation results (`ninerr.blinded-ai-eval.v1`) are always labeled `isHumanJudgment: false` and reported separately from human rubrics.

---

## 1. Three Experimental Arms

| Arm | Label | Description |
| --- | --- | --- |
| `armA` | Coding agent without Ninerr | Unassisted HTML/CSS generation with raw hex colors, physical directional styles (`margin-left`, `text-align: left`), missing responsive rules, and no deterministic pre-export verification or redesign AST checks. |
| `armB` | Coding agent with Ninerr | Ninerr Design Intelligence (`planDesignDirections`, `evaluateTaste`, `compileMotionStylesheet`, `lintMotionCss`), domain tokens, native WCAG-AA `@ninerr/component-sources` (`buildComponentOperations`), Critique + Vision checks, 6-framework export adapters (HTML, JSX, Tailwind, Vue, Svelte, Astro), and Tier 1+2 redesign with `verifyFunctionalInvariance` and SHA-256 rollback. |
| `armC` | Other static design skill baseline | Reproducible local model of a static prompt-only design guideline skill: semantic CSS variables and a responsive grid with basic accessible contrast, without Ninerr's deterministic token audit, multi-framework compilation, Critique auto-repair, or AST functional-invariance guardrails. |

Every arm is inspected by the **same** local deterministic evaluators under identical offline conditions (`cdpBlockedRequests: 0`, zero network egress, `$0` cloud inference cost): `auditDesignSystem`, `lintMotionCss`, `scoreAccessibilityFindings`, `exportHtml`, and optionally local headless Edge/Chromium DOM & computed-contrast inspection via `--vision`.

---

## 2. 14 Application Categories

| Task ID | Category | Domain | Direction | Kind |
| --- | --- | --- | --- | --- |
| `saas-dashboard` | SaaS Dashboards | `enterprise-saas` | `ltr` | Greenfield |
| `developer-tools` | Developer Tools | `developer-tools` | `ltr` | Greenfield |
| `ai-chat-workspace` | AI Chat Applications | `ai-workspace` | `ltr` | Greenfield |
| `healthcare-clinical` | Healthcare Applications | `healthcare` | `ltr` | Greenfield |
| `ecommerce-storefront` | E-Commerce | `ecommerce` | `ltr` | Greenfield |
| `product-landing` | Landing Pages | `ecommerce` | `ltr` | Greenfield |
| `enterprise-console` | Enterprise Interfaces | `enterprise-saas` | `ltr` | Greenfield |
| `mobile-first-app` | Mobile-First Applications | `consumer-mobile` | `ltr` | Greenfield |
| `forms-onboarding` | Forms & Onboarding | `consumer-mobile` | `ltr` | Greenfield |
| `analytics-observability` | Analytics | `admin-data` | `ltr` | Greenfield |
| `creative-studio` | Creative Tools | `creative-portfolio` | `ltr` | Greenfield |
| `technical-docs` | Documentation | `editorial` | `ltr` | Greenfield |
| `arabic-rtl-workspace` | Arabic RTL Applications | `ai-workspace` | `rtl` | Greenfield (`ar-SA`) |
| `complex-existing-redesign` | Complex Existing Applications | `fintech` | `ltr` | Existing React+Tailwind Refactor |

---

## 3. Measured Metrics

1. **Automated Rubric Points (`0–65`) & Percent (`%`)** — weighted sum across Code Quality (`15`), Accessibility (`15`), Responsive Integrity (`10`), Functional Preservation (`10`), Brand & System Coherence (`5`), Execution Speed (`5`), and Zero-Egress Resource Cost (`5`).
2. **Accessibility Score (`0–100`)** — WCAG contrast, heading hierarchy, form labels, landmark coverage, reduced motion, and rendered DOM contrast under `--vision`.
3. **Design Consistency Score (`0–100`)** — token audit score (`auditDesignSystem`), semantic variable adherence, and direction/typography coherence.
4. **Code Quality Score (`0–100`)** — framework adapter output validity and structural composition cleanliness.
5. **Functional Preservation (`0–100`)** — JSX/TSX AST invariance and SHA-256 rollback integrity for existing-app refactoring (`complex-existing-redesign`).
6. **Responsive Behavior (`pass/fail`) & Arabic RTL Fidelity (`pass/fail`)** — desktop + mobile viewport non-overflow and logical CSS + `dir="rtl"` propagation.
7. **Deterministic Defects vs. Advisory Warnings** — hard WCAG/contrast/overflow/invariance failures (`defectCount`, `kind === "deterministic-defect"`) strictly separated from non-blocking warning advisories (`advisoryWarningCount`, `kind !== "deterministic-defect" && severity === "warning"`).
8. **Estimated Token Budget** — approximate output footprint (`bytes / 4`).
9. **Execution Latency (`ms`)** — wall-clock execution duration per task.
10. **Repair Iterations & Network Egress** — critique/redesign repair count and CDP blocked third-party network attempts (`cdpBlockedRequests`).
11. **Blinded Multimodal AI Aesthetics (`0–20`), UX (`0–15`), Total (`0–35`), & Inter-Rater Agreement** — collected separately via `ninerr.blinded-ai-eval.v1`:
    - `meanAbsDiffAesthetic20` — mean absolute reviewer difference on aesthetic score (`0–20`).
    - `meanAbsDiffUx15` — mean absolute reviewer difference on UX score (`0–15`).
    - `meanAbsDiffTotal35` — mean absolute reviewer difference on combined AI score (`0–35`).
    - `within3PtsRate` — fraction of candidate pairs where reviewer totals differ by `<= 3` points.
    - `pairwiseRankConcordance` — fraction of intra-task candidate pairs ranked in identical order by reviewers.

---

## 4. Reproducible CLI & SDK Usage

### CLI

```bash
# Run deterministic 14-task comparative benchmark across Arms A, B, and C
node bin/ninerr.mjs benchmark compare --out comparative-static.json --replace

# Include real headless Chromium/Edge rendered vision & WCAG contrast inspection
node bin/ninerr.mjs benchmark compare --vision --out comparative-vision.json --replace

# Run a subset of tasks with JSON output
node bin/ninerr.mjs benchmark compare --task saas-dashboard,arabic-rtl-workspace --json

# Generate a scrubbed, seeded, order-randomized blinded evaluation pack (HTML + desktop & mobile PNGs)
node bin/ninerr.mjs benchmark blind-pack ./blind-eval-pack --task saas-dashboard,developer-tools,ai-chat-workspace,healthcare-clinical,ecommerce-storefront,arabic-rtl-workspace --seed 20261202 --replace

# Validate >= 2 independent AI reviewer submissions (must set isHuman: false), unblind, and compute agreement
node bin/ninerr.mjs benchmark blind-score --pack ./blind-eval-pack/public/manifest.json --key ./blind-eval-pack/private-unblind-key.json --reviews ./judge-alpha.json,./judge-beta.json --out ./blind-scored.json --replace
```

> [!WARNING]
> Keep `private-unblind-key.json` isolated from reviewers. Only share the `./blind-eval-pack/public/` directory (`manifest.json`, `candidates/`, and `screenshots/`) with independent multimodal reviewers. `scoreBlindedEvaluationPack` rejects packs with fewer than `2` reviewers, any reviewer with `isHuman !== false`, tampered `packSha256`, or incomplete scores.

### Programmatic SDK

```ts
import {
  BLINDED_EVAL_SCHEMA,
  COMPARATIVE_ARMS,
  COMPARATIVE_SCHEMA,
  COMPARATIVE_TASKS,
  createBlindedEvaluationPack,
  runComparativeEvaluation,
  scoreBlindedEvaluationPack,
} from "@thehalfmoon/ninerr/sdk";
```

---

## 5. Recorded Qualification Results

Full verified outputs—covering all 14 comparative tasks in both static (`960 ms`) and real headless Edge `--vision` (`430940 ms`) modes, honest remaining component-level contrast/heading defects, exact inter-rater agreement (`pairwiseRankConcordance: 1.0`, `within3PtsRate: 1.0`), and individual blinded AI reviewer scores and critiques on real exported artifacts—are preserved in [COMPARATIVE_AND_BLINDED_EVAL_2026-12-01.md](../docs/evidence/COMPARATIVE_AND_BLINDED_EVAL_2026-12-01.md).
