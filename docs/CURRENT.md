# Ninerr — Canonical Program State

Latest founder decision: **2026-12-01** (`docs/provenance/FOUNDER_DIRECTIVE_2026-12-01_RELEASE_AND_ADOPTION.md`). For the current `main` commit, consult GitHub; the older SHA references below are historical evidence anchors.

## Wave 1–6 Release Qualification, `v0.1.0` Polish & Final Closeout (`2026-12-02`)

Following `d27221f` (`#489`, merged with all 8 engineering subsystems), six final qualification & polish waves complete `ninerr v0.1.0` release closeout without altering the `62`-tool MCP contract or preserved Desktop/browser-editor code:
- **Wave 1 (`#490`, merged `b6d0a1c`):** Reconciled `docs/CAPABILITY_MATRIX.md`, completed universal `ninerr connect` client config/skill installation across all 8 targets (`codex`, `claude`, `opencode`, `antigravity`, `cursor`, `gemini`, `zain`, `sdk`), and verified live Claude Code `2.1.291` + Codex `0.163.0` + OpenCode `2.3.2` MCP sessions (`docs/evidence/UNIVERSAL_CLIENTS_2026-12-01.md`).
- **Wave 2 (`#491`, merged `43255c7`):** Added `ai-workspace` 10th archetype with RTL typography, RTL/keyboard Taste rules, 22 official Ninerr skills, 48 WCAG-AA components, and 10-stage LTR/RTL `ninerr workflow` + `<60s` `ninerr quickstart` (`tests/universal-connect.test.mjs`, `tests/rtl-a11y-workflow.test.mjs`).
- **Wave 3 (`#492`, merged `5532db4`):** Added 11-contract Edge E2E functional invariance & SHA-256 rollback fixture suite and isolated production redesign verification (`tests/redesign-functional-journey.test.mjs`, `docs/evidence/REDESIGN_QUALIFICATION_2026-12-01.md`).
- **Wave 4 (`#493`, merged `19211d5`):** Added 14-task 3-arm comparative evaluation (`ninerr.comparative-eval.v1`) and separately versioned blinded multimodal AI evaluation (`ninerr.blinded-ai-eval.v1`, `isHumanJudgment: false`, preserving `humanAesthetic: null` / `humanUx: null`) in `docs/evidence/COMPARATIVE_AND_BLINDED_EVAL_2026-12-01.md` and `tests/comparative-and-blinded-eval.test.mjs`.
- **Wave 5 (`#494`, merged `9679cdb`):** Reconciled `README.md`, `docs/SDK.md`, `docs/ENGINE.md`, `docs/MCP_CLIENTS.md`, `docs/CAPABILITY_MATRIX.md`, added `tests/docs-examples.test.mjs`, and executed candidate tarball, SBOM, bundle, and install/upgrade/uninstall rehearsals (`docs/evidence/RELEASE_CANDIDATE_V0_1_0_2026-12-01.md`).
- **Wave 6 — `v0.1.0` Product Polish (`#495`, merged `f9fd13c`):** Added `@layer ninerr-base` (`box-sizing: border-box`, `:focus-visible`, fluid media, reduced-motion guard), raised dark muted text contrast, wrapped/fixed all `48` components down to `320px`, eliminated nested `<main>` landmarks (`dashboard-shell`, `rtl-app-shell`), added `unicode-bidi: isolate` RTL metrics & contextual copy, strengthened `taste:mobile-touch-target`, updated `mcp.ts` `41 -> 48` count, added `tests/responsive-a11y-polish.test.mjs`, and advanced blinded AI score from `17.75/35` to `28.42/35` (`6/6` wins, `isHumanJudgment: false`, `human=null`) in `docs/evidence/V0_1_0_DESIGN_POLISH_EVAL_2026-12-02.md` with green 3-OS GitHub Actions CI.
- **Closeout & Final Release Packet (`#496`, merged `5be1b02`):** Reconciles documentation counts (`docs/MCP.md`, `README.md`, `CLAUDE.md`, `docs/CAPABILITY_MATRIX.md`, `docs/CURRENT.md`), preserves `docs/evidence/V0_1_0_FINAL_RELEASE_PACKET_2026-12-02.md`, and establishes the original `v0.1.0` tag (`5be1b0233b455c8b85c9c6118cf799bfd3944c49`).
- **Scoped npm Package Distribution (`#497`):** Updates the distributable npm package name in `scripts/build-engine.mjs` to `@thehalfmoon/ninerr` (`0.1.0`) while preserving the `ninerr` CLI executable, updates `scripts/check-release-tag.mjs` and `.github/workflows/release.yml` to support `v0.1.0-npm.1` while keeping `v0.1.0` intact, and aligns SDK/install docs (`README.md`, `docs/ENGINE.md`, `docs/SDK.md`, `docs/MCP_CLIENTS.md`, `docs/RELEASE.md`).

**Master Product, Engineering and Execution Directive (founder, 2026-11-27, latest):** Continuous autonomous engineering is authorized to build Ninerr into the independent, local-first design intelligence layer for AI (`docs/provenance/FOUNDER_DIRECTIVE_2026-11-27_MASTER.md`), tracked in `docs/CAPABILITY_MATRIX.md`. The headless engine (`v0.1.0` baseline) remains the first priority while expanding across declarative headless authoring, design intelligence, taste, motion, skills, editable components, design systems, zero-egress real-browser vision, design critic & bounded improvement, safe existing-application redesign, research, connect CLI/SDK, reproducible benchmarks, and real-world dogfooding. Desktop and web editor code stay preserved and compatible; Desktop/UI direction and external publication / tagging remain founder-owned.

**Agent-first (founder, 2026-11-14):** v0.1.0 is a headless design engine for agents over MCP and a CLI (`docs/provenance/FOUNDER_DECISION_2026-11-14_AGENT_FIRST_HEADLESS.md`). The migration plan and the reclassified release gates are in `docs/HEADLESS.md`. Its increments 2 to 5 are merged: the headless engine (#470), history, undo and exports (#472), the engine package with `ninerr doctor` (#473), the engine as the release artifact (#474), and client setup (#468). OpenCode ran the full flow in real sessions; Claude Code and Codex wait on the person's accounts (`docs/evidence/HEADLESS_CLIENTS_2026-11-14.md`). The Desktop and web editor are frozen, not removed. The paragraph below is the earlier, Desktop-first direction of the same day, kept as history.

**New first release target: v0.1.0**, superseding all earlier references to v1.0.0 as the first public release. The founder retains the Desktop and UI implementation, clean-machine and real screen-reader acceptance, legal source-offer adoption and final release decision. Engineering continues non-UI implementation, security, test infrastructure, release provenance and CI without autonomous Desktop/UI edits. No release tag or publication is authorized. The source of authority is `docs/provenance/FOUNDER_DECISION_2026-11-14_V0_1_0_DESKTOP_UI_OWNERSHIP.md`; earlier program descriptions below remain as historical evidence.

The human gates have written protocols: a clean-machine install and a real screen-reader pass, each run on the exact candidate and recorded in `docs/evidence/` (`docs/ACCEPTANCE.md`). The last P10 run, on test candidate `079631a`, passed every check it could run (`docs/evidence/P10_CANDIDATE_TEST_079631a_2026-11-14.md`); it is not evidence for a later commit.

Prior canonical state recorded: 2026-11-13 (main `338e463`)

## Since 2026-11-07

`docs/COMPLETION_LEDGER.md` is the running record of what is complete, in review and remaining, with the exact merges and tests. In short:
- R04 whole-process egress landed (#394, #396, #397), and the CI and release gates were hardened (#401–#403).
- Component sources (#405): the catalog and registry items (#404, #406); reviewed import into a codebase (#407); schema v2, design tokens and item tokens (#408–#410, founder decision 2026-11-09); components, instances, editing inside them and swap and slot properties (#411, #412, #414); MCP tools for them (#413); Meta Astryx as a first-class source (#415).
- Jev is retired as a gate (#417, founder decision 2026-11-13). Generated component records are held to data only and to their pinned sha256 by `scripts/check-generated-records.mjs` in the Foundation checks.
- Merged on 2026-11-13 after their exact-head checks: Astryx tokens (#420); HTML export (#418) and Tailwind export (#434); align and distribute (#419), pages (#422) and typography (#424) in the inspector; agents' dry run and base revision (#425); schema v2 scale workloads (#426); #382 fixed (#427) and #383's escaped names (#436); and CI throughput and reliability (#428, #431, #437, #438, #440, #442). Later the same day: the Astryx integration completed (#429, #435); the auto layout panel (#423), snapping (#430), constraints (#432) and right-to-left text direction (#433); PNG and SVG copy (#439); MCP `set_attributes` (#443); reduced motion on the canvas (#444); desktop upgrade and uninstall docs and ADR-0008, proposed, for breakpoints (#441). Then text styles (#446), MCP `set_layout` (#447), #351 and #94 closed (#448, #449), and a recorded disposition for every open issue (#450). The founder then decided the pending brief as written (`docs/provenance/FOUNDER_DECISION_2026-11-13_PENDING_BRIEF.md`) and approved #349's fix (#456). What remains: the owner's details on the written offer (#457), and the candidate the founder names, on which P10 runs (`docs/COMPLETION_LEDGER.md`).
- On 2026-11-13 the founder directed engineering to finish the product, and named the canvas, layout, design-system, design-to-code, component-source, agent, accessibility and desktop-installation capabilities as committed scope (`docs/provenance/FOUNDER_DIRECTIVE_2026-11-13_COMPLETE_PRODUCT.md`).

The frontier is still P10. Nothing is released.

## Program

**The frontier: P10, release candidate hardening.** P09's criteria are met, with stated limits (`docs/evidence/P09_EXIT_2026-11-07.md`), and the seven-project dogfooding was rerun at `38c9254` (`docs/evidence/P09_DOGFOODING_2026-11-07.md`). Ninerr is not qualified and nothing is released. The dogfooding drives the editor from source; CI tests each packaged archive, and no installer has been tried on a clean machine. Open from P09: #376 (a real screen reader), #377 (an intermittent refusal in dogfooding), #382 and #383 (style values). The local reference path, M01 to M05, is merged; its packaged and offline gates on #366 have not been run.

What follows is the state as of P08 closeout, kept as written.

**P08 — Deep qualification and dogfooding.** N0, Ninerr independence and migration (umbrella #190), is `CLOSED_CANONICAL`. The founder renamed the product to Ninerr on 2026-10-08 and set the order: N0, P08 deep qualification and dogfooding, P09 Ninerr UI and UX, P10 release candidate hardening, then the release gate (`docs/MASTER_PLAN.md`). The founder authorized the program through the release gate on 2026-10-13; v1.0.0 is created only after the exact candidate passes every P10 criterion.

Status: **P08 CLOSEOUT.** Every engineering exit criterion is met, with stated limits (`docs/evidence/P08_EXIT_QUALIFICATION_2026-10-11.md`). On 2026-10-13 the founder resolved the decisions P08 was waiting on and authorized P09, P10 and the release gate (`docs/provenance/FOUNDER_AUTHORIZATION_2026-10-13_COMPLETION.md`; the decisions and the P09 and P10 acceptance criteria are in `docs/MASTER_PLAN.md`). P08 closes once the gate-13 reference protocol and the P08-G4 budgets are recorded against current measurements (#275), #268 is resolved as decided, and #300 and #329 are resolved or dispositioned. N0 closed on 2026-10-09, with every exit criterion verified (`docs/evidence/N0_CLOSE_2026-10-09.md`). Each N0 grain landed through its own PR with exact-head CI, Jev qualification and review, and its evidence is in the `N0_*` records under docs/evidence. N0 delivered:
- the identity census (G1);
- the persisted-data and host migrations with backward compatibility (G2), and the #185 write-back fix;
- the package scope, product, tooling, runtime and prose identity (G3);
- Ninerr's own MCP surface (G4);
- the retirement of all donor-product recovery tooling and records (G5);
- the coherence audit (G6);
- the A/B source-rights audit, the Apache-2.0 license, the notices and the Electron corresponding source (G7);
- the documentation (G8);
- the independence regression gate in CI, with a narrow, reviewed allowlist (G9);
- the repository rename to `TheHalfMoon/Ninerr`, with its redirects verified (G10);
- the repository cleanup: a contributing guide, issue and PR templates, the repository description and topics, and the public docs (G11).

P08 tests complete end-to-end journeys repeatedly and adds property and state-machine coverage, before any final UI design (P09). Its grains G1 to G11 are merged, each with its own P08 record under docs/evidence. G11 dogfooded Ninerr on seven public open-source projects (`docs/evidence/P08_G11_DOGFOODING_2026-10-11.md`).

Since the exit record, independent P08 follow-ups have landed, each with a regression test that failed first, fresh-context review and exact-head CI:
- the editor is ready only after its change stream has caught up (#302, PR #304);
- a hung browser test fails by its name, and what it opened is closed after it, so the run ends (#305, PRs #307 and #311);
- a page's `#id` rules apply on the canvas (#297, PR #309);
- the import review says when a chosen stylesheet file answers a web address or several links, and an undo or revert that would bring back an unsafe stylesheet is refused (#299, PRs #308 and #313);
- write-back no longer writes over a file style it cannot read exactly, a data-loss fix found in review, and a conflict's choice that fails half-way leaves nothing to act on wrongly (#291, PRs #312, #317 and #318);
- a page's @scope rules with ids apply, code export keeps every id unique in the export, and a guard bounds the cost of many id rules (#310, PRs #316, #319 and #322);
- each frame's @keyframes apply to it alone, and a project's stylesheets have a 16 MiB budget in all (#299, PRs #320 and #321).

Since then, more follow-ups have landed the same way:
- an edit copies and checks only what it changes, not the whole document: at 50,000 layers a property edit went from 1,165 ms to 133 ms at p50 in one session, and measured 95 ms in a later one on the same machine (#252, PRs #324, #325 and #326);
- one edit could hang the host with a restored snapshot whose parents loop; a snapshot must now be one tree (#327, PR #328), and a deep chain inside one transaction no longer overflows the stack (#329 item 1, PR #330);
- a timed-out editor wait now says what the editor showed (#300, PR #331);
- the evidence store refuses other letter case, dangling links, missing drives and NTFS stream names (#270, PR #332);
- the import stack reads no field from a polluted prototype, and its unchecked transport is private (#94, PR #333);
- the SBOM check reports copies of one package with different hashes (#135, PR #334);
- intake records roles that remove native semantics (#89, PR #335), and the import fixpoint covers `<plaintext>` (#132, PR #336);
- Visual Git refuses invisible or hidden-data text and mixed commit formats, and an open removes the staging folders a crashed create left (#64, PRs #337, #338 and #339);
- the Windows CI `ECONNRESET` was reproduced on Node 22 and fixed in the test client (#306, PR #340).

The seven-project dogfooding was run again on `1987c77` with the same outcomes as its record (#230).

#268 (Windows access lists) is decided: a small Windows-only native boundary reads owners and access lists, and the no-process rule stands.

## Canonical main

`5be1b0233b455c8b85c9c6118cf799bfd3944c49` (pre-PR #497 baseline; tagged `v0.1.0`)

`f9fd13c52154c0c7778d885ec3373878b7b3eebf` was the normal merge commit for PR #495 (`v0.1.0` polish), followed by PR #496 (`5be1b0233b455c8b85c9c6118cf799bfd3944c49`) and PR #497 (`@thehalfmoon/ninerr` npm package scoping for `v0.1.0-npm.1`). Consult live GitHub `main` for the latest commit SHA.

## Before the first release tag (now v0.1.0)
1. **License.** Resolved: Ninerr is Apache-2.0 (`LICENSE`), after the A/B source-rights audit (`docs/evidence/N0_G7A_LICENSE_2026-10-09.md`).
2. **Private vulnerability reporting.** Resolved: it is enabled and verified (`SECURITY.md`).
3. **Publisher signing.** Decided: the release may ship without publisher signing or notarization, stated as such, with checksums and Sigstore build provenance (#139).
4. **LGPL corresponding source.** The binding is done (`docs/provenance/ELECTRON_CORRESPONDING_SOURCE.json`), and the release workflow verifies it live (`docs/evidence/N0_G7B_ELECTRON_SOURCE_2026-10-09.md`). Decided: the release carries that source alongside its artifacts.
5. **The tag.** Under the founder's 2026-11-14 update, the first tag is `v0.1.0` (retained at `5be1b0233b455c8b85c9c6118cf799bfd3944c49`), and the scoped npm publication release uses `v0.1.0-npm.1` under `@thehalfmoon/ninerr@0.1.0`. Final UI/human acceptance (`35%` human evaluation rubric remains unmeasured / `null`) is explicitly disclosed in release evidence.

## Canonical facts
- Product: **Ninerr**, licensed under Apache-2.0. The repository is `TheHalfMoon/Ninerr`.
- Ninerr does not depend on any donor product or any donor's identity (`docs/evidence/N0_G6_COHERENCE_AUDIT_2026-10-09.md`). The audited register of every source is `docs/provenance/LICENSE_REGISTER.json`.
- CI runs the full suite on Linux, macOS and Windows (P08-G7). On PR #495 (`b7f1ef2`): Windows skipped 7 tests (POSIX proxy wrapper, no FIFOs, POSIX mode), while Linux and macOS skipped 13 tests (Windows NTFS/drive paths and native ACL tests); every skip states its reason where it runs.

## The program before the rename
The state of every phase, grain and gate up to N0 is recorded unchanged in `docs/evidence/PROGRAM_STATE_2026-10-09.md`. There, grains 1 to 9, P03, P04, the P05 slices, P06 and PC are `CLOSED_CANONICAL`, P07 Release is active, and P00's gates have the states the record gives them.
