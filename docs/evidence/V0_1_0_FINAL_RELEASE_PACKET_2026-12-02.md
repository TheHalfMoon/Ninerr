# Ninerr v0.1.0 Final Release Packet & Operational Sign-Off (2026-12-02)

> [!IMPORTANT]
> **Release Hold & Governance Notice:** No `v0.1.0` git tag, no `npm publish`, and no GitHub Release have been created. External tagging, npm registry publication, and GitHub Release publication require explicit founder authorization (`docs/RELEASE.md`, `docs/provenance/FOUNDER_DECISION_2026-11-14_AGENT_FIRST_HEADLESS.md`). Preserved Desktop (`packages/desktop`) and browser editor (`packages/studio-web`) packages remain untouched.

---

## 1. Release Identity, Availability & Source Anchor

| Field | Value |
| --- | --- |
| **Product / Package** | `ninerr` (`version: 0.1.0`, `Apache-2.0`) |
| **Repository** | `TheHalfMoon/Ninerr` |
| **Code & Test Qualification Anchor** | `f9fd13c52154c0c7778d885ec3373878b7b3eebf` (PR #495 merge commit on `main`, verified on PR head `b7f1ef21db23f8b469b2ea7210283a7031edfbe0`) |
| **Release Closeout Docs PR** | PR #496 (`docs/v0-1-0-final-closeout-and-release-packet` — final tarball, canonical UTF-8 LF `sbom.cdx.json`, `release-bundle`, and `SHA256SUMS` are re-generated on exact post-merge `main`) |
| **Node.js Runtime Engine** | `^22.18.0 \|\| >=24.11.0` (verified on `Node v24.19.0` & CI `Node 22.x`) |
| **npm Package Name Check (`npm view ninerr`)** | Checked `2026-12-02`: `E404 Not Found` (`https://registry.npmjs.org/ninerr` unclaimed / no conflicting public package) |
| **Retained Artifacts Location (Host)** | Retained outside repo working tree under `<release-dir>` (`ninerr-0.1.0.tgz`, `sbom.cdx.json`, `release-bundle/`, `SHA256SUMS`, `FINAL_RELEASE_PACKET.md`) |

---

## 2. Preserved Product Surface (`v0.1.0`)

All capabilities from PRs #480–#495 remain intact and verified:

- **Headless Engine & MCP Surface:** `62` MCP tools (`5` lifecycle + `57` design/intelligence/component/token/vision/redesign/reference catalog tools) over `stdio` and loopback `http`.
- **Native Component Library:** `48` editable WCAG-AA token-bound components across `8` categories (plus `189` pinned Meta Astryx records across `15` license-gated sources).
- **Design Intelligence, Taste & Motion:** `10` domain archetypes (including `ai-workspace` and Arabic RTL typography), `3`-direction planner, brief-aware Taste + anti-slop rules, `8` motion tokens + `13` presets (`prefers-reduced-motion`), and `22` official agent skills.
- **Multi-Framework Exporters & Design Systems:** `6` code export targets (`html`, `jsx`, `tailwind`, `vue`, `svelte`, `astro`), W3C DTCG JSON & CSS custom properties, `@layer ninerr-base` (`box-sizing: border-box`, `:focus-visible`, responsive media, reduced-motion guard), and 3-way component registry updates.
- **Vision, Critic & Safe Redesign:** Zero-egress Chromium/Edge CDP visual inspection (`1440x900`, `375x812`, `320x568`), unified static + rendered critique & auto-improve loop, 3-tier existing-app redesign with Whole-File `@babel/parser` AST Business-Logic Invariance Gate, SHA-256 plan tokens, and byte-for-byte rollback.
- **Universal Adoption & SDK:** Unified `ninerr` CLI (`init`, `quickstart`, `workflow`, `connect`, `export`, `design`, `motion`, `components`, `tokens`, `preview`, `critique`, `audit`, `improve`, `redesign`, `research`, `benchmark`, `mcp`, `doctor`), `8` `ninerr connect` client integrations (`codex`, `claude`, `opencode`, `antigravity`, `cursor`, `gemini`, `zain`, `sdk`), and programmatic `ninerr` / `ninerr/sdk` ESM API.

---

## 3. Cross-Platform CI Qualification (`PR #495` Head `b7f1ef21db23f8b469b2ea7210283a7031edfbe0`)

Every required check ran and passed on the exact PR #495 commit prior to normal merge (`f9fd13c52154c0c7778d885ec3373878b7b3eebf`):

| Job / Workflow | Platform | Outcome | Duration | Exact Test Totals / Scope |
| --- | --- | --- | --- | --- |
| `Foundation checks` (run `46959621597`) | `ubuntu-latest` (`Node 22`) | **PASS** | `8m46s` | `1476` total: `1463` pass, `0` fail, `13` skipped (`2` Windows NTFS/drive tests `#270` + `11` Windows ACL tests) |
| `Foundation checks (windows-latest)` | `windows-latest` (`Node 22`) | **PASS** | `15m08s` | `1474` total: `1467` pass, `0` fail, `7` skipped (`3` POSIX proxy-wrapper `#266` fail-closed + `3` Windows no-FIFO + `1` POSIX owner/mode check `#268`) |
| `Foundation checks (macos-latest)` | `macos-latest` (`Node 22`) | **PASS** | `11m06s` | `1474` total: `1461` pass, `0` fail, `13` skipped (`2` Windows NTFS/drive tests `#270` + `11` Windows ACL tests `#268`) |
| `Desktop package (linux-x64)` | `ubuntu-latest` | **PASS** | `7m15s` | Frozen Desktop app archive, corresponding-source check, offline smoke & journey |
| `Desktop package (win32-x64)` | `windows-latest` | **PASS** | `3m40s` | Frozen Desktop app archive, corresponding-source check, offline smoke & journey |
| `Desktop package (darwin-arm64)` | `macos-latest` | **PASS** | `3m25s` | Frozen Desktop app archive, corresponding-source check, offline smoke & journey |
| `delegate-review` (`open-code-review`) | `ubuntu-latest` | **PASS** | `12s` | Deterministic delegation diff & rule resolution |
| Identity Gate & Census | All runners / local | **PASS** | — | `node scripts/identity-census.mjs --verify` + `node scripts/identity-census.mjs --check` -> `0` findings (`912` files on PR #495; `913` files on PR #496) |
| Smoke Test (`npm run smoke`) | Local & Release | **PASS** | — | Document SHA-256 `5a8a64868a84411d5d3620416d205963fa8f47e66749159cfebba6e805bd0785`, Emitted JSX `be063c7d78b0a482dfa9583f71daf0c5bdbb35db7612f0694deee34f5598a4de` |

---

## 4. Universal Client Adoption Matrix (`2026-12-02`)

| Client Target | Host Probe (`2026-12-02`) | Verified Capabilities | Current Status | Remaining Host Constraint |
| --- | --- | --- | --- | --- |
| **Claude Code** | `2.1.291` installed | Config + `22` skills + live MCP handshake (`62` tools), project create/edit/export | **Live-Verified** | Requires active Claude account session (`docs/evidence/UNIVERSAL_CLIENTS_2026-12-01.md`) |
| **Codex CLI** | `codex-cli 0.163.0` installed | Config + `22` skills + live MCP `WardPulse` workflow + real-browser `critique_design` (`23` findings) + `export_design` (`7,269` B) | **Live-Verified (bounded)** | `2026-12-02` comparative run (`gpt-6-luna`, `180s` cap) timed out on `rtk` Windows shell commands (`Set-Content` missing) after Arm B wrote export |
| **OpenCode** | `opencode v2.3.2` installed | Config + `22` skills + live MCP create/inspect/export/undo/redo/elicitation/stale-lock recovery | **Live-Verified** | None for headless MCP |
| **Antigravity** | Host runtime + `.gemini` targets | Config generation (`ninerr connect antigravity`) + `22` skill install + SDK (`ninerr/sdk`) | **Config/SDK-Verified** | Native desktop host pane integration not separately automated in headless suite |
| **Gemini CLI** | `gemini 0.62.0` installed | `ninerr connect gemini` `~/.gemini/settings.json` generation & `22` skills; `gemini mcp list` probed | **Configured / Discovered** | Interactive Google OAuth login & live inference unexecuted on non-interactive host |
| **Cursor** | CLI absent on PATH | Offline `~/.cursor/mcp.json` / project `.cursor/mcp.json` + `.cursor/skills` generation | **Config/Skill-Verified** | Cursor GUI binary not installed/running on host |
| **Zain Workbench** | CLI absent on PATH | Offline MCP manifest + `22`-skill install target (`tests/universal-connect.test.mjs`) | **Config/Skill-Verified** | Zain Workbench GUI app not installed/running on host |
| **Programmatic ESM SDK** | `Node v24.19.0` | `import * as ninerr from "ninerr/sdk"` clean outside repo root, offline quickstart (`~852ms` wall-clock in rehearsal), 10-stage workflow, comparative/blinded APIs | **Live-Verified** | None |

---

## 5. Quality, Benchmark & Comparative Evaluation Progression

> [!NOTE]
> Automated scores (`65` pts max) measure deterministic Accessibility, Code Quality, Responsive Integrity, Functional Preservation, Brand Coherence, Speed, and Zero Egress. Blinded qualitative scores (`35` pts max) in PR #495 were produced by **isolated multimodal AI judges (`isHumanJudgment: false`)**; the human rubric remains **`unmeasured-pending-human-evaluation` (`humanAesthetic: null`, `humanUx: null`)**.

| Suite | Wave 4 Baseline (`19211d5`) | `v0.1.0` Polish (`f9fd13c`) | Delta / Verified Evidence |
| --- | --- | --- | --- |
| `npm run benchmark` (14 categories, static) | `64.14 / 65` | **`64.44 / 65` (`99.1%`)** | Option A tightened `taste:mobile-touch-target` CSS `min-height`/`min-width` detection (`docs/evidence/V0_1_0_DESIGN_POLISH_EVAL_2026-12-02.md`) |
| Comparative Static (14 tasks) | Arm B: `64.34 / 65` | Arm B: **`64.55 / 65` (`99.28%`, `0` defects)** | vs Arm A `39.60 / 65` (`55` defects), Arm C `59.30 / 65` (`2` defects); `14/14` responsive & RTL |
| Comparative `--vision` (14 tasks, headless Edge) | Arm B: `62.68 / 65` | Arm B: **`63.91 / 65` (`98.34%`, `0` defects)** | vs Arm A `39.55 / 65` (`120` defects), Arm C `59.24 / 65` (`2` defects); **`14/14` task wins**, `0px` mobile overflow down to `320px` |
| Blinded Multimodal AI (6 tasks, 2 fresh AI judges) | Arm B: `17.75 / 35` (`6/6` wins) | Arm B: **`28.42 / 35` (`6/6` wins)** | **`+10.67 / 35` gain** vs Arm C `10.58 / 35` and Arm A `3.50 / 35`; `within3PtsRate = 1.0`, `pairwiseRankConcordance = 1.0`, `meanAbsDiffTotal35 = 0.78`, `isHumanJudgment = false` |

---

## 6. Verification & Reproducible Packaging Commands (Run on Exact Final `main`)

After PR #496 merges cleanly onto `main`, the final release verification step executes directly on the checked-out merge commit:

```bash
# 1. Integrity, census, SBOM, smoke & benchmark gates
node scripts/identity-census.mjs --verify
node scripts/identity-census.mjs --check
node scripts/sbom.mjs --check
npm run smoke
npm run benchmark
npm run check

# 2. Deterministic double-pack parity (identical SHA-256 across both builds)
node scripts/build-engine.mjs --pack
node scripts/build-engine.mjs --pack

# 3. Canonical UTF-8 LF CycloneDX 1.5 SBOM & self-verifying evidence bundle (run with output directed to <release-dir> outside repo checkout)
node -e "const{execFileSync}=require('node:child_process'),fs=require('node:fs');fs.writeFileSync('<release-dir>/sbom.cdx.json',execFileSync('node',['scripts/sbom.mjs'],{encoding:'utf8'}).replace(/\r\n/g,'\n'),'utf8');"
node scripts/release-bundle.mjs <release-dir>/release-bundle --source-commit <FINAL_MAIN_SHA>
node scripts/release-bundle.mjs --verify <release-dir>/release-bundle
```

Offline install, `<60s` first-run adoption (`ninerr doctor`, `ninerr quickstart`, `ninerr workflow`), in-place upgrade reinstall, and clean `npm uninstall -g` preserving user `.ninerr` project folders are verified against the final tarball (`ninerr-0.1.0.tgz`) before retaining all artifacts in `<release-dir>`.

---

## 7. Founder Execution Runbook (Tag, Attest, Publish & Rollback — Unexecuted)

**STOP — Do NOT run these commands without explicit founder sign-off:**

1. **Pre-Tag Live Dependency Audit (`workflow_dispatch` on exact final `main` SHA):**
   - Run `gh workflow run dependency-audit.yml --ref main` and verify `0` advisories on exact final `<FINAL_MAIN_SHA>`.
2. **Create & Push Annotated Release Tag (`v0.1.0`):**
   - `git checkout main && git pull --ff-only`
   - `git tag -s v0.1.0 -m "Ninerr v0.1.0"` (or annotated `git tag -a v0.1.0 -m "Ninerr v0.1.0"` per signing policy)
   - `git push origin v0.1.0`
   - Pushing `v0.1.0` triggers `.github/workflows/release.yml` (`build` -> `desktop` -> `collect` -> keyless OIDC Sigstore `attest` -> unpublished draft GitHub Release `v0.1.0`).
3. **Publish npm Package (`ninerr@0.1.0`, currently `E404` / unclaimed):**
   - After verifying draft GitHub Release assets, `SHA256SUMS`, and Sigstore provenance attestations:
   - `npm publish ./ninerr-0.1.0.tgz --access public` (with maintainer 2FA/OTP as configured).
   - Review and explicitly publish the draft GitHub Release once npm verification (`npm view ninerr version`) succeeds.
4. **Rollback Procedure (if an issue is discovered immediately post-publish):**
   - Within npm's unpublish policy window or post-window deprecation: `npm deprecate ninerr@0.1.0 "Withdrawn; see security advisory"` (or `npm unpublish ninerr@0.1.0` if eligible), convert/delete the draft or pre-release GitHub Release, and apply a corrective patch commit -> `v0.1.1` (do not reuse `v0.1.0`).

---

## 8. Draft Release Notes (`v0.1.0`)

**Ninerr v0.1.0 — Headless-First Design Intelligence Engine for AI Agents & Developers**

Ninerr `v0.1.0` delivers a local-first, offline-capable (`0` mandatory cloud APIs or network egress), Apache-2.0 design intelligence engine, CLI, stdio/HTTP MCP server (`62` tools), and programmatic Node.js SDK (`ninerr/sdk`). Agents gain structured design briefs & 3-direction planning across `10` domain archetypes, brief-aware Taste & anti-slop critique, `8` motion tokens + `13` reduced-motion-safe presets, `48` WCAG-AA editable native components + `189` pinned Meta Astryx records, real Chromium/Edge visual telemetry (`--vision`), safe AST-verified existing-codebase redesign (`@babel/parser` invariance gate + byte-for-byte rollback), `6` framework exporters (`html`, `jsx`, `tailwind`, `vue`, `svelte`, `astro`), `22` installable official skills, and one-command integration across Codex, Claude Code, OpenCode, Antigravity, Gemini CLI, Cursor, Zain, and Node.js.

---

## 9. Known Limitations & Post-`v0.1.0` Roadmap

### Known Limitations (`v0.1.0`)
- **Unmeasured Blinded Human Rubric (`35%` weight):** `humanAesthetic` and `humanUx` remain `null` (`unmeasured-pending-human-evaluation`) pending qualified human review over scrubbed blinded artifacts. All qualitative comparison gains (`28.42/35`) reflect isolated AI judges (`isHumanJudgment: false`).
- **Blinded Judge Polish Headroom Identified in PR #495:** Secondary nav/control targets (`36px`–`40px` vs `44px` preferred mobile ergonomic target), nesting `<header>` inside `<main>` on `dashboard-shell`/storefront compositions, width alignment of `560px` alert/command boxes inside `1200px` frames, `command-bar` inline `role="dialog"` / listbox `tabindex` / `aria-labelledby` tab linkage, sparse table/chart row density, and `body` canvas rule inside `@scope ([data-ninerr-page])` (`workflow.ts`, `comparative-eval.ts`).
- **Client Live Coverage Boundaries:** Gemini CLI `0.62.0` live inference awaits interactive Google OAuth login; Cursor & Zain Workbench GUIs are offline config/skill-verified without active host GUI binaries; `2026-12-02` bounded live Codex CLI comparative hit `180s` `SIGTERM` on `rtk` Windows shell commands after Arm B exported `wardpulse-clinical-triage.html`.
- **Platform & Desktop Scope:** Windows refuses POSIX browser proxy wrapper scans (`#266`) and lacks FIFOs (`7` Windows test skips in CI); Desktop and browser editor packages (`packages/desktop`, `packages/studio-web`) remain founder-owned and excluded from `v0.1.0` npm artifact publication.

### Post-`v0.1.0` Roadmap
1. **Human Rubric Qualification (`v0.1.x`):** Collect blinded human designer scores (`humanAesthetic`, `humanUx`) over `ninerr benchmark blind-pack` exports without altering offline deterministic gates.
2. **Component & Composition Craft Polish (`v0.2.0`):** Lift top `<header>` outside `<main>` consistently, standardize `44px` minimum interactive controls, refine `command-bar` modal/ARIA linkage & listbox focus, align `toast-alert`/`command-bar` container widths, and enrich chart/table/image slot density.
3. **Additional Client & Multimodal Harness Coverage:** Complete OAuth-enabled Gemini CLI & GUI Cursor/Zain live MCP journeys cleanly inside Windows/POSIX sandboxes.
