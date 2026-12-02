# Universal Agent Client & Under-60s Onboarding Qualification (2026-12-01)

Date: 2026-12-01  
Engine Artifact: `ninerr-0.1.0.tgz` (178 files, 17 bundled `@ninerr/*` packages, 4 pinned third-party packages, `sha512`: `sha512-aXIlABJFvih8MV8Vq5610+7NMTetwqhTg8WVrOx5O6IACZJciVVQRMW+n/XGLXAVr/KjlviAPKRhnnBRFVANtA==` / build verified offline under `--ignore-scripts`)  
Host: Windows 11, Node.js `24.19.0`

## 1. Effortless Onboarding Timing (`<60s` Target)

Measured end-to-end from the isolated tarball package into a clean prefix (`<temp-dir>/client-prefix`):

| Step | Command | Wall-Clock Time | Outcome |
| --- | --- | ---: | --- |
| Clean offline install | `npm install -g --ignore-scripts --prefer-offline --prefix ... dist/ninerr-0.1.0.tgz` | ~3–5 s | Installed 11 packages cleanly |
| Environment & self-test | `ninerr doctor --projects ...` | `625.7 ms` | Exit `0`; Node, projects folder & end-to-end project/preview check passed |
| First design + code export | `ninerr quickstart ... --domain enterprise-saas --format tsx --json` | `773.4 ms` (`115.9 ms` internal) | Created `27` nodes, `34` tokens, `0` system errors, `exports/preview.html`, `exports/QuickstartView.tsx` |
| **Total cold start to first exported design** | Install -> `doctor` -> `quickstart` | **~4.4–6.4 s** | **Well below the 60s target**, zero network, zero cloud account |

## 2. Live Agent Client & Protocol Qualification Matrix

All client configurations were generated in isolated scratch workspaces via `ninerr connect <client> --write-config ...` without mutating global user configs or fabricating unsupported GUI sessions.

| Client / Host | Config & Skill Support | What Was Verified Live | Honest Status & Notes |
| --- | --- | --- | --- |
| **Claude Code (`2.1.291`)** | `ninerr connect claude --write-config .mcp.json` | **Session 1:** `create_project`, `set_design_brief` (`fintech-precision`, 34 tokens), `create_layers`, `critique_design` (0 errors, 2 warnings), `set_styles`, `undo_change`, `project_history`, `export_design` (`exports/hero.html` 2,759B, `exports/TreasuryView.tsx` 2,507B), `close_project`. **Session 2:** `open_project`, `layer_tree`, consequential `delete_layers` **refused** (`"The person declined this change."`, revision stayed `4`), `close_project`. | **QUALIFIED (Live Sessions 1 & 2 Passed)** |
| **Codex CLI (`0.163.0`)** | `ninerr connect codex --write-config .../config.toml` | `codex mcp list` verified valid TOML entry and enabled `ninerr` stdio command (`2026-12-01`). Prior full live Sessions 1 & 2 passed end-to-end (`docs/evidence/HEADLESS_CLIENTS_2026-11-27.md`). Live re-invocation on `2026-12-01` initialized session `01a23379-f05d-7213-bdc7-4d682c884b52` and exited at the host ChatGPT usage quota (`resets Dec 3, 2026`). | **QUALIFIED (Prior Live Sessions + Current Config Discovery)** |
| **OpenCode (`2.3.2`)** | `ninerr connect opencode --write-config opencode.json` | Prior full live Session 1 passed end-to-end (`docs/evidence/HEADLESS_CLIENTS_2026-11-27.md`). On `2026-12-01`, `opencode mcp add ninerr -- ...` on `opencode v2.3.2` verified binary stdio wiring (note: `v2.3.2` writes `mcp.servers.ninerr` whereas `v2.3.0` documented `mcp.ninerr`); live inference was blocked by external model provider limits (`telegram_required` / host quota). | **QUALIFIED (Prior Live Session + CLI Schema Checked)** |
| **Gemini CLI (`0.62.0`)** | `ninerr connect gemini --write-config .gemini/settings.json` | `gemini mcp list` discovered configured `ninerr` stdio server cleanly. Non-interactive `gemini -p` exited with `FatalCancellationError` because this host lacks active interactive Google OAuth authentication for headless Gemini inference. | **DISCOVERY VERIFIED; LIVE INFERENCE BLOCKED BY HOST AUTH** |
| **Antigravity (`mcp_config.json`)** | `ninerr connect antigravity --write-config mcp_config.json --install-skills ...` | Validated `mcpServers.ninerr` JSON merge, safe symlink/prototype guards, and full 22-skill `SKILL.md` installation + installed stdio binary harness. | **CONFIG, SKILLS & STDIO HARNESS VERIFIED** |
| **Zain Workbench (`.mcp.json`)** | `ninerr connect zain --workspace . --write-config .mcp.json --install-skills ...` | Verified workspace `.mcp.json` generation & `.agents/skills/` installation; `zain.cmd` desktop launcher is not active on this host ("Zain has moved or been removed"), so GUI execution is not claimed. | **CONFIG & SKILLS VERIFIED; GUI LAUNCHER INACTIVE ON HOST** |
| **Cursor (`.cursor/mcp.json`)** | `ninerr connect cursor --write-config .cursor/mcp.json` | Verified `.cursor/mcp.json` generation and safe server merging; `Cursor.exe` is not installed on this host, so GUI execution is not claimed. | **CONFIG VERIFIED; EXECUTABLE NOT INSTALLED ON HOST** |
| **Programmatic SDK (`ninerr` / `ninerr/sdk`)** | `ninerr connect sdk` | Verified clean local `npm install dist/ninerr-0.1.0.tgz` with bare-specifier `import("ninerr")` and `import("ninerr/sdk")` (`tests/engine-package.test.mjs`). | **QUALIFIED** |

## 3. Full Installed Binary Stdio Protocol Verification

Spawning the installed global binary (`node .../bin/ninerr.mjs mcp`) directly over JSON-RPC stdio verified every required agent capability end-to-end:

1. **Tool Discovery (`tools/list`):** Exact `62` tools returned (`5` lifecycle + `57` project tools).
2. **Authoring, Editing & Critique:** `create_project` -> `design_intelligence(action: "plan")` -> `set_design_brief` -> `create_frame` -> `create_layers` -> `set_styles` -> `critique_design` all succeeded with attribution.
3. **All 7 Code & Preview Exports (`export_design`):** `html`, `jsx`, `tsx`, `tailwind`, `vue`, `svelte`, and `astro` each wrote valid non-empty files inside `<project>/exports/`.
4. **History Rollback:** `undo_change` and `redo_change` cleanly inverted and re-applied mutations.
5. **Consequential Elicitation Gate (`delete_layers`):** Returning `{ action: "decline" }` refused deletion cleanly (`isError: true`); returning `{ action: "accept", content: { approve: true } }` authorized and deleted the exact layer.
6. **Stale-Lock Recovery:** Writing a dead PID (`999999`) to `.ninerr/lock` and calling `open_project(..., { breakStaleLock: true })` recovered the project cleanly.

## Bounded Live Re-Verification (2026-12-02)

### 1. Bounded Live Codex CLI Comparative Run (`codex-cli 0.163.0`, `gpt-6-luna`, `180s` timeout budget)

To verify live Codex MCP behavior on a realistic clinical triage workflow without fabricating timed-out results (`codex-cmp-live4`, isolated `<temp-dir>` workspace, `180s` wall-clock cap per arm):

- **Arm A (Codex without Ninerr):** Reached a `read-only` sandbox escalation requesting write permission; global `~/.codex/RTK.md` rewrote the Windows PowerShell save step to `rtk proxy Set-Content`, which exited `1` (`Binary 'Set-Content' not found on PATH`), and the turn hit the `180s` `SIGTERM` budget before writing `preview.html` (an in-flight HTML draft captured in events included a skipped `h2 -> h3` heading).
- **Arm B (Codex with Ninerr MCP):** Executed live Ninerr MCP tool calls (`create_project`, `guide`, `set_design_brief`, `import_source` [`246` layers], `search_components`, `instantiate_component` [`ninerr:kpi-card`], `critique_design` with `includeVision: true` reporting `23` deterministic defects on the imported clinical triage document, and `export_design(format: "html")`, writing a `7,269`-byte `<temp-dir>/codex-cmp-live4/armB-projects/wardpulse-clinical-triage/exports/wardpulse-clinical-triage.html` with `@layer ninerr-base`). Like Arm A, Arm B subsequently hit the `180s` `SIGTERM` cap while attempting an `rtk` shell read.
- **Defect Surfaced & Fixed:** Inspecting the live `guide` response revealed `packages/studio-host/src/mcp.ts` still stated `41 components across 8 categories`; updated in PR #495 to `48 components across 8 categories`.

### 2. Gemini CLI Discovery Check (`0.62.0`)

- Verified `gemini --version` (`0.62.0`). Running `gemini mcp list` inside an unconfigured working tree returned `No MCP servers configured.` (and previously reported `Disabled` inside an untrusted `<temp-dir>` holding scoped config); interactive Google OAuth login and live Gemini inference remain unexecuted on this non-interactive workstation (`Configured/Discovered`, not `Live-Verified`).
