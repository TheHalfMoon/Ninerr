# Claude Project Instructions

**Latest founder directive (2026-12-01, Final Release Qualification & Universal Adoption Directive):** Continues directly from the completed eight-phase program (`docs/provenance/FOUNDER_DIRECTIVE_2026-12-01_RELEASE_AND_ADOPTION.md`, extending `docs/provenance/FOUNDER_DIRECTIVE_2026-11-27_MASTER.md`). Preserve the headless design engine, all 62 MCP tools, all existing subsystems, security/zero-egress boundaries, and the intact Desktop and browser editor. Complete universal agent client qualification, reproducible comparative A/B/C + separately versioned blinded AI evaluation (keeping unmeasured human rubrics strictly `null`), expanded multi-app functional redesign qualification, accessibility/RTL/security qualification, and turnkey `ninerr v0.1.0` release-candidate readiness.

*Prior directives:* `docs/provenance/FOUNDER_DIRECTIVE_2026-11-27_MASTER.md` (Master Product, Engineering and Execution Directive), `docs/provenance/FOUNDER_DECISION_2026-11-14_AGENT_FIRST_HEADLESS.md`, and `docs/HEADLESS.md`.

Ninerr repository governance and canonical evidence are authoritative. Read `AGENTS.md` and `docs/MASTER_PLAN.md` before changing product code. Do not restart completed phases or rewrite accepted architecture unless live evidence requires it.

## Cloud-ready project tooling

This repository vendors its Claude-facing tooling under `.claude/skills/`. Do not look for these tools only in a developer home directory, Windows path, npm, or PyPI.

Project-local skills:
- `.claude/skills/ps-start`
- `.claude/skills/ps-build`
- `.claude/skills/ps-review`
- `.claude/skills/ps-doctor`
- `.claude/skills/ps-close`
- `.claude/skills/ps-spec`
- `.claude/skills/ps-resume`
- `.claude/skills/ps-checkpoint`
- `.claude/skills/ps-init`
- `.claude/skills/ps-dormammu`

The existing project is already planned and implemented through the current canonical frontier. Do not run `ps-start` or use `ps-init` to replace established project documents merely because pstack was added. Use the relevant review/build/doctor/resume skills against the existing plan.

## Capabilities

Probed via `ps-doctor` on Windows host (`Node.js v24.19.0`, `npm 11.17.0`, `git 2.56.1.windows.1`, `gh 2.96.0`):

- repository context: native workspace search/read tools (Graft when already available per `AGENTS.md`)
- pstack workflow: project-local `.claude/skills/ps-*` (`ps-review`, `ps-doctor`, `ps-resume`, `ps-close`, etc.)
- correctness & security review: fresh-context subagents + inline correctness/security bars (dedicated ECC reviewer agent pack absent)
- parsimony review: inline parsimony bar (`ponytail` skill absent)
- product & browser eyes: `@ninerr/vision` (`playwright-core 1.56.1` + system Microsoft Edge via `discoverBrowser()`); standalone `chrome-devtools` MCP absent
- canvas gate: inline confirmation / existing MCP elicitation (`ecc-plan-canvas` absent)
- Alibaba Open Code Review: `ocr v1.14.6` (`open-code-review`) installed (`ocr delegate preview` / `ocr delegate rule` deterministic file & rule resolution; `.github/workflows/open-code-review-delegate.yml`) — LLM endpoint unconfigured for `ocr review`, so code review runs via fresh-context subagents
- installed AI client CLIs probed: Claude Code (`2.1.291`), Codex CLI (`0.163.0`), Gemini CLI (`0.62.0`), OpenCode (`v2.3.2`); `cursor` and `zain` CLIs absent on PATH (config/skill targets verified locally)
- mechanical gate: `npm run check` (`scripts/check-syntax.mjs`, `scripts/check-generated-records.mjs`, `tests/*.test.mjs`), `npm run smoke`, `node scripts/identity-census.mjs --check`, `node scripts/identity-census.mjs --verify`, `npm run sbom`, `npm run benchmark`
- independent review: fresh-context reviewer subagent over exact diff (`ps-review` + exact head audit)
- product & qualification tracking: `docs/MASTER_PLAN.md`, `docs/CAPABILITY_MATRIX.md`, `docs/CURRENT.md`

Jev is no longer used for reviews, qualification or engineering decisions (founder decision 2026-11-13, `docs/provenance/FOUNDER_DECISION_2026-11-13_RETIRE_JEV.md`). Do not invoke it. Never print, echo, commit, or request `TYPESAFE_API_KEY`.

## Change workflow

For each implementation grain:

1. Verify live GitHub state and current canonical `main`; do not trust stale SHAs.
2. Read the applicable acceptance criteria in `docs/MASTER_PLAN.md` and issue/PR evidence.
3. Keep the branch scoped and reviewable.
4. Run repository mechanical tests and targeted tests.
5. Use `ps-review` for the diff. A missing optional review provider must degrade visibly according to the skill rather than silently skipping a review bar.
6. Run Alibaba Open Code Review evidence.
7. Get an independent review of the exact candidate (a fresh-context reviewer over the diff), and mutation-test the rules the change adds.
8. Repair findings and rerun affected qualification after any code-changing repair.
9. Merge only after required exact-head checks pass.
10. After merge, verify canonical `main` and post-merge CI before declaring the grain closed.

Use normal merge commits. Do not squash, rebase, force-push, or rewrite history. Never fabricate tests, review output, CI, tool execution, or release evidence.

## Current program direction

Continue autonomously from the live canonical frontier in `docs/CURRENT.md` and `docs/CAPABILITY_MATRIX.md` under the 2026-12-01 Final Release Qualification and Universal Adoption Directive (`docs/provenance/FOUNDER_DIRECTIVE_2026-12-01_RELEASE_AND_ADOPTION.md`) and 2026-11-27 Master Directive (`docs/provenance/FOUNDER_DIRECTIVE_2026-11-27_MASTER.md`), keeping genuine security, correctness, licensing, zero-egress, exact-head review/CI, and release-integrity gates intact. Git tags and external releases (`npm publish`, GitHub Release publishing) remain gated on explicit founder authorization, and Desktop/UI direction remains with the founder.
