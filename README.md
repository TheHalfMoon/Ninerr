# Ninerr

**Design everything AI builds.**  
*The design intelligence layer for AI. Every AI agent becomes a better designer with Ninerr.*

Ninerr is a free, Apache-2.0, local-first, headless-first, model-agnostic design intelligence engine for AI coding agents and software developers. It gives any agent — Codex, Claude Code, OpenCode, Antigravity, Cursor, Gemini CLI, Zain Workbench, or your own Node.js workflow — deterministic design planning, taste and accessibility critique, motion tokens, 48 native WCAG-AA components, real-browser visual inspection, safe AST-verified redesign of existing codebases, and multi-framework code export, all 100% locally with zero mandatory cloud services, accounts, subscriptions, API keys, or telemetry.

> **Official npm package (`v0.1.0`):** Install Ninerr globally from npm as `@thehalfmoon/ninerr` (`npm install -g @thehalfmoon/ninerr`), then run `ninerr quickstart`. The `ninerr` CLI executable, local-first offline architecture, desktop app (`packages/desktop`), and browser editor (`packages/studio-web`) remain intact alongside the headless-first engine (`docs/evidence/V0_1_0_FINAL_RELEASE_PACKET_2026-12-02.md`).

## Quick start (<60 seconds offline)

Ninerr requires Node.js `22.18+` (22.x) or `24.11+`. Installing fetches dependencies; once installed, Ninerr operates offline with zero mandatory cloud APIs, accounts, subscriptions, or default network egress.

```bash
# Official npm installation
npm install -g @thehalfmoon/ninerr
ninerr quickstart

# Or build/verify from a source checkout
npm ci --ignore-scripts

# Verify environment, projects folder, and offline readiness
node bin/ninerr.mjs doctor

# Generate client config (Codex, Claude Code, OpenCode, Antigravity, Cursor, Gemini CLI, Zain, SDK) & install 22 official Ninerr skills
node bin/ninerr.mjs connect codex --install-skills ./ninerr-skills

# Zero-to-designed-and-exported quickstart (<60s offline) or 10-stage LTR/RTL autonomous workflow
node bin/ninerr.mjs quickstart ./acme-console --domain enterprise-saas --format tsx
node bin/ninerr.mjs workflow ./arabic-ops --domain ai-workspace --locale ar-SA --direction rtl --format html

# Initialize a new local design project folder
node bin/ninerr.mjs init ./acme-console --name "Acme Console"

# Plan 3 WCAG-AA aesthetic directions or inspect an existing app workspace
node bin/ninerr.mjs design plan --domain fintech --name "Ledger"
node bin/ninerr.mjs redesign inspect ./path/to/your-app

# Run the 14-category offline benchmark, comparative 3-arm benchmark, and blinded AI eval pack
npm run benchmark
node bin/ninerr.mjs benchmark compare
```

To install `@thehalfmoon/ninerr` globally (`npm install -g @thehalfmoon/ninerr`) or build the standalone Ninerr Engine tarball locally, see `docs/ENGINE.md` and `docs/MCP_CLIENTS.md`. To use Ninerr programmatically from Node.js (`import * as ninerr from "@thehalfmoon/ninerr/sdk"`), see `docs/SDK.md`.

## Client integrations

| Client / SDK | Setup Command (`ninerr connect`) | Verification Status (`2026-12-02`) |
| --- | --- | --- |
| **Claude Code** (`2.1.291`) | `node bin/ninerr.mjs connect claude --install-skills ./ninerr-skills` | Live-verified MCP session (`62` tools) + `22` skills + elicitation |
| **Codex CLI** (`0.163.0`) | `node bin/ninerr.mjs connect codex --install-skills ./ninerr-skills` | Live-verified MCP session, vision critique & export (2026-12-02 bounded compare timed out at `180s` in Windows `rtk` shell step) |
| **OpenCode** (`v2.3.2`) | `node bin/ninerr.mjs connect opencode --install-skills ./ninerr-skills` | Live-verified MCP session, history undo/redo, stale-lock recovery |
| **Antigravity** | `node bin/ninerr.mjs connect antigravity --install-skills ./ninerr-skills` | Config + `22` skill install + programmatic SDK verified |
| **Gemini CLI** (`0.62.0`) | `node bin/ninerr.mjs connect gemini --install-skills ./ninerr-skills` | Config & CLI discovery probed (`gemini mcp list`); live inference awaits interactive Google OAuth |
| **Cursor / Zain** | `node bin/ninerr.mjs connect cursor` / `node bin/ninerr.mjs connect zain` | Offline MCP config + `22`-skill install verified; host GUI apps inactive on test machine |
| **Node.js ESM SDK** | `import * as ninerr from "@thehalfmoon/ninerr/sdk"` | Verified offline outside repo root |

## Core capabilities

- **Headless Engine & MCP Server (`packages/studio-host`, `packages/mcp-protocol`, `bin/ninerr.mjs`):** Stdio MCP server exposing 5 project lifecycle tools and 57 project design tools, per-document authorization, human elicitation for consequential writes, stale-lock recovery, and `--workspace` codebase binding. See `docs/MCP.md` and `docs/HEADLESS.md`.
- **Ninerr Intelligence, Taste & Motion (`packages/design-intelligence`):** 10 domain archetypes (including `ai-workspace` and Arabic RTL typography), 3-direction WCAG-AA aesthetic planner, brief-aware Taste & anti-slop evaluator (including RTL/keyboard & target-size rules), 8 motion tokens + 13 presets with mandatory `prefers-reduced-motion` compilation, and 22 official Ninerr agent skills.
- **Ninerr Components & Design Systems (`packages/component-sources`, `packages/document-model`, `packages/studio-host`):** 48 editable, token-bound WCAG-AA native components across 8 categories (including `chat-thread`, `prompt-composer`, `tool-call-card`, and `rtl-app-shell`), multi-mode design tokens (Light / Dark / WCAG AAA High-Contrast), W3C DTCG import/export, CSS-property-type-aware design-system audits, responsive `@media`/`@container` breakpoints, `@layer ninerr-base` reset + `:focus-visible`, and 3-way component registry updates.
- **Ninerr Vision & Critic (`packages/vision`, `packages/design-assurance`):** Zero-dependency native Node CDP driver over local Chromium/Edge/Chrome with 3-layer zero-egress containment, multi-viewport screenshots (`1440x900`, `375x812`, `320x568`), pure-JS PNG pixel diffing, computed DOM/contrast/overflow telemetry, unified static + rendered critique, and bounded in-memory auto-improvement.
- **Existing-Application Redesign Engine (`packages/studio-host/src/redesign.ts`, `packages/code-ir`):** Offline framework/styling/token/contract discovery, 3-tier bounded CSS & JSX patching (`className`, `cn`, `clsx`, `cx`, `twMerge`, `classNames`), Whole-File `@babel/parser` AST Business-Logic Invariance Gate, SHA-256 plan tokens, atomic multi-file writes, and byte-for-byte rollback journals.
- **Ninerr Research (`packages/studio-host/src/research.ts`, `packages/import-stack`):** Local rights-aware reference packs (`observed-inspiration-only`), offline HTML/CSS pattern extraction, and explicit opt-in CLI-only pinned-IP HTTPS metric capture (`ninerr research capture --allow-network`).
- **Multi-Framework Exporters & Local SDK (`packages/studio-host/src/code.ts`, `packages/studio-host/src/sdk.ts`):** Export designs to HTML, React JSX, Tailwind TSX, Vue 3 SFC, Svelte 5 SFC, and Astro, or embed Ninerr directly via `@thehalfmoon/ninerr/sdk`.
- **Reproducible Benchmarks, Comparative Eval & Blinded Multimodal AI Eval (`benchmarks/README.md`, `benchmarks/COMPARATIVE.md`, `scripts/benchmark.mjs`):** 14-category offline benchmark, 3-arm comparative evaluation (`ninerr benchmark compare` with optional headless browser `--vision`), and separately versioned blinded multimodal AI evaluation (`ninerr benchmark blind-pack`, `blind-score`, labeled `isHumanJudgment: false`), strictly separating deterministic automated scores (max 65 pts) from unmeasured pending blinded human rubrics (35 pts, `humanAesthetic: null`, `humanUx: null`).
- **Browser Editor & Desktop App (`packages/studio-web`, `packages/canvas`, `packages/renderer`, `packages/desktop`):** Loopback-only browser editor (`npm start`) and sandboxed Electron desktop app. See `docs/DESKTOP.md`.

## Evaluation summary (`v0.1.0`)

| Benchmark / Protocol | Wave 4 Baseline | `v0.1.0` Polish (`f9fd13c`) | Measurement Scope |
| --- | --- | --- | --- |
| 14-Category Benchmark (`npm run benchmark`) | `64.14 / 65` | **`64.44 / 65` (`99.1%`)** | Offline deterministic score (`humanAesthetic: null`, `humanUx: null`) |
| 14-Task Comparative Static | `64.34 / 65` | **`64.55 / 65` (`0` defects)** | Arm B vs Arm A `39.60/65`, Arm C `59.30/65` (`14/14` responsive & RTL) |
| 14-Task Comparative `--vision` (Edge) | `62.68 / 65` | **`63.91 / 65` (`0` defects)** | Arm B vs Arm A `39.55/65`, Arm C `59.24/65` (**`14/14` task wins**, `0px` mobile overflow) |
| 6-Task Blinded Multimodal AI (`isHumanJudgment: false`) | `17.75 / 35` | **`28.42 / 35` (`6/6` wins)** | `2` isolated AI judges (`pairwiseRankConcordance: 1.0`, vs Arm C `10.58/35`, Arm A `3.50/35`); **AI evidence only — not human evaluation** |

## Known limitations & post-`v0.1.0` roadmap

- **Limitations (`v0.1.0`):** Blinded human qualitative review (`35%` weight: `humanAesthetic`, `humanUx`) remains unmeasured (`null`); Gemini CLI `0.62.0` live inference awaits interactive Google OAuth and Cursor/Zain GUIs were not active on the test host; blinded AI judges also flagged secondary `36px`–`40px` control heights, `<header>` inside `<main>` in composed shells, `560px` widget width alignment, and sparse table/chart row density for future polish.
- **Post-`v0.1.0` Roadmap:** Collect independent human blinded evaluations (`v0.1.x`), standardize `44px` ergonomic target heights & extracted top-level `<header>` composition (`v0.2.0`), and expand OAuth/GUI live MCP verification across Gemini CLI, Cursor, and Zain.

## Testing & verification

```bash
npm test              # Full automated test suite
npm run smoke         # Offline end-to-end smoke workflow
npm run benchmark     # 14-category reproducible offline benchmark
```

`npm start` launches the studio host and prints a loopback link to the editor. Projects live in your "Ninerr Projects" folder unless `NINERR_PROJECTS` or `--projects <folder>` specifies another owner-only local directory. See `docs/DESKTOP.md` and `docs/MIGRATION.md`.

## Documentation

- `docs/CAPABILITY_MATRIX.md`: Full capability qualification matrix with test, review, and dogfooding evidence.
- `docs/ENGINE.md` & `docs/MCP_CLIENTS.md`: Building the headless engine, `<60s` quickstart, and connecting Codex, Claude Code, OpenCode, Antigravity, Cursor, Gemini CLI, Zain, or SDK workflows.
- `docs/SDK.md`: Programmatic local ESM API (`@thehalfmoon/ninerr` / `@thehalfmoon/ninerr/sdk`).
- `docs/MCP.md`: MCP tool catalog, workspace binding, and authorization boundaries.
- `docs/ARCHITECTURE.md`: Subsystem architecture and invariants.
- `benchmarks/README.md` & `benchmarks/COMPARATIVE.md`: 14-category benchmark rubric, 3-arm comparative protocol, and blinded multimodal AI protocol.
- `docs/evidence/V0_1_0_DESIGN_POLISH_EVAL_2026-12-02.md` & `docs/evidence/V0_1_0_FINAL_RELEASE_PACKET_2026-12-02.md`: Post-polish evaluation evidence & final `v0.1.0` release closeout packet.
- `docs/evidence/DOGFOODING_2026-11-27.md`, `docs/evidence/UNIVERSAL_CLIENTS_2026-12-01.md`, `docs/evidence/REDESIGN_QUALIFICATION_2026-12-01.md`, `docs/evidence/COMPARATIVE_AND_BLINDED_EVAL_2026-12-01.md`, & `docs/evidence/RELEASE_CANDIDATE_V0_1_0_2026-12-01.md`: Reproducible qualification records.
- `docs/DESKTOP.md`, `docs/MIGRATION.md`, `docs/RELEASE.md`: Desktop security model, project migrations, and signed release verification.
- `SECURITY.md` & `CONTRIBUTING.md`: Security boundaries, vulnerability reporting, and contribution workflow.
- `docs/CURRENT.md` & `docs/MASTER_PLAN.md`: Program status and roadmap records.

## License & provenance

Ninerr is licensed under the Apache License 2.0 (`LICENSE`).

- `THIRD_PARTY_NOTICES.md` lists third-party software notices.
- `docs/provenance/LICENSE_REGISTER.json` records every audited source and dependency.
- `docs/DONORS.md` records studied projects and exact provenance.
- `docs/provenance/ELECTRON_CORRESPONDING_SOURCE.json` binds the desktop Electron runtime to its exact corresponding source.
