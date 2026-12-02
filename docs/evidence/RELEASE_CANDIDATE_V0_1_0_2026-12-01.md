# Ninerr v0.1.0 Release Candidate Qualification Evidence (2026-12-01)

This record captures the offline `v0.1.0` headless-engine release-candidate qualification rehearsal run prior to release approval.

> [!IMPORTANT]
> **No release authorization or publication:** No git tag (`v0.1.0`), no `npm publish`, and no GitHub Release were created during this qualification run. External tagging and publication remain founder-owned (`docs/RELEASE.md`, `docs/provenance/FOUNDER_DECISION_2026-11-14_AGENT_FIRST_HEADLESS.md`). Preserved Desktop (`packages/desktop`) and browser editor (`packages/studio-web`) packages remain untouched.

---

## 1. Release Candidate Identity & Reproducible Packaging

- **Rehearsed source revision:** `84f8b1a191204e30cbef8ce5f5018b45aeb96f40` (PR #493 head, merged into `main` at `19211d5`; because documentation updates in PR #494 include `README.md` which `scripts/build-engine.mjs` packages, `release-bundle.mjs --verify` is re-run on exact final `main` post-merge)
- **Declared product version & license:** `ninerr@0.1.0` (`Apache-2.0`)
- **Capability parity verified across docs and runtime (`tests/docs-examples.test.mjs`):**
  - MCP Surface: `5` lifecycle + `57` catalog = `62` MCP tools
  - Native Component Library: `48` WCAG-AA components across `8` categories
  - Domain Archetypes: `10` (including `ai-workspace` and Arabic RTL)
  - Official Agent Skills: `22`
  - Code Export Adapters: `6` (`html`, `jsx`, `tailwind`, `vue`, `svelte`, `astro`) plus W3C DTCG JSON & CSS custom properties
  - Agent Integrations: `8` `ninerr connect` targets (`codex`, `claude`, `opencode`, `antigravity`, `cursor`, `gemini`, `zain`, `sdk`)

### Double-Build Engine Tarball Parity (`node scripts/build-engine.mjs --pack`)

| Build | Elapsed (`ms`) | Byte Size | `ninerr-0.1.0.tgz` SHA-256 |
| --- | --- | --- | --- |
| Build 1 | `6291.9` | `794286` | `fac9cd9ace76826ad259327f23c9eae68b274ee5c61d3517225bef114abbe0e0` |
| Build 2 | `5065.1` | `794286` | `fac9cd9ace76826ad259327f23c9eae68b274ee5c61d3517225bef114abbe0e0` |

Result: **Byte-for-byte identical** across repeated runs (`0` timestamp or host-path drift).

---

## 2. SBOM, License Policy, & Self-Verifying Release Bundle

| Artifact / Command | Result | Exact Digest / Count |
| --- | --- | --- |
| `node scripts/sbom.mjs --check` | **PASS** (`0` violations) | Verified lockfile hashes, overrides, and SPDX allowlist |
| `node scripts/sbom.mjs` (`sbom.cdx.json`) | **PASS** (`55151` bytes UTF-8 LF) | `64` components, serial `urn:uuid:e36e67cf-0383-82ff-b984-7669e82a0b22`, SHA-256 `107785be34b96524f7fc79035778f3bbc7981fac7d85f5eede2e22ef88ea128a` |
| `node scripts/release-bundle.mjs <bundle> --source-commit <sha>` | **PASS** (`44` files) | `bundle/MANIFEST.json` SHA-256 `1e0839e678f915137a17a23735f814e5f3a3b634feb822662d480ffa934cce07` |
| `node scripts/release-bundle.mjs --verify <bundle>` | **PASS** (`0` mismatches) | Every file SHA-256, smoke report, notice, and Electron binding verified |

```text
# SHA256SUMS excerpt from candidate rehearsal
fac9cd9ace76826ad259327f23c9eae68b274ee5c61d3517225bef114abbe0e0  ninerr-0.1.0.tgz
107785be34b96524f7fc79035778f3bbc7981fac7d85f5eede2e22ef88ea128a  sbom.cdx.json
1e0839e678f915137a17a23735f814e5f3a3b634feb822662d480ffa934cce07  bundle/MANIFEST.json
```

---

## 3. Clean Offline Install, Adoption (`<60s`), Upgrade, & Uninstall Rehearsal

Executed in an isolated npm global prefix (`<rc-staging>/prefix`) with `--ignore-scripts --prefer-offline --no-audit --no-fund` and isolated projects directory (`<rc-staging>/projects`):

| Step | Measured Timing / Metric | Verified Outcome |
| --- | --- | --- |
| Clean tarball install (`npm install -g --prefix ... ninerr-0.1.0.tgz`) | `4928.1 ms` | Installed `ninerr@0.1.0` cleanly with `--ignore-scripts` |
| `ninerr --version` | `0.1.0` | Binary resolves cleanly outside repository root |
| `ninerr doctor --projects <rc-staging>/projects` | `884.3 ms` | Node `24.19.0`, projects folder check, end-to-end project/preview creation all `ok` |
| `ninerr quickstart <rc-staging>/projects/qs-app --domain enterprise-saas --format tsx --json` | `851.8 ms` wall-clock (`116.3 ms` internal, `< 60s`) | `27` nodes, `34` tokens, `0` system errors, wrote `.ninerr/project.json`, `exports/preview.html`, `exports/QuickstartView.tsx` |
| `ninerr workflow <rc-staging>/projects/wf-ltr --domain fintech --format vue --json` | `148.9 ms` (`10` stages) | `34` tokens, `0` deterministic defects, `1` auto-improve iteration (`35 -> 34`), `7695` HTML bytes + `7304` Vue SFC bytes + `tokens.css` + `tokens.dtcg.json` |
| `ninerr workflow <rc-staging>/projects/wf-rtl --domain ai-workspace --locale ar-SA --direction rtl --format html --json` | `145.3 ms` (`10` stages) | `rtl: true`, `0` deterministic defects, `1` auto-improve iteration (`58 -> 56`), `9078` HTML bytes + `tokens.css` + `tokens.dtcg.json` |
| `ninerr connect all --projects <rc-staging>/projects --install-skills <rc-staging>/skills --json` | `5` classic MCP configs + `22` skills | Verified `22` installed official skill directories under `<rc-staging>/skills` |
| `ninerr benchmark compare --task saas-dashboard,arabic-rtl-workspace --json` | `2` tasks offline | Arm B `64.6 / 65` automated points; `humanAesthetic: null`, `humanUx: null` |
| In-place upgrade (`npm install -g --prefix ... ninerr-0.1.0.tgz` + `ninerr doctor`) | `4512.2 ms` | Upgraded in place, `ninerr doctor` passed, `.ninerr/project.json` and `exports/` preserved across `qs-app`, `wf-ltr`, and `wf-rtl` |
| Clean uninstall (`npm uninstall -g --prefix ... ninerr`) | Removed `28` packages (`2s`) | Installed binary removed (`binExistsAfter: false`), user project folders (`qs-app`, `wf-ltr`, `wf-rtl`) preserved untouched |
