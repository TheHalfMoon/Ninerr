# Redesign Engine Qualification & 6-App Dogfooding Evidence (2026-12-01)

## 1. Scope & Qualification Summary

This report records the independent qualification of `@ninerr/studio-host` redesign capabilities (`analyzeCodebase`, `planRedesign`, `applyRedesignPlan`, `rollbackRedesign`, `verifyCssTokenPatchInvariance`, and `verifyFunctionalInvariance`) across:

1. **Real-Browser 11-Contract Interactive Web App E2E Qualification** ([tests/redesign-functional-journey.test.mjs](../../tests/redesign-functional-journey.test.mjs) + [tests/fixtures/redesign-functional-app/](../../tests/fixtures/redesign-functional-app/App.tsx)) executed in headless Microsoft Edge via `@ninerr/vision` (`withContainedBrowser`).
2. **Isolated 6-Application Source Dogfooding Suite** executed offline against temporary scratch copies outside every canonical workspace (source/config files only, `<= 512 KB` per file, dependencies and build outputs excluded, every isolated copy deleted immediately after byte-for-byte SHA-256 rollback verification).

All checks ran locally with zero network egress to external origins (`cdpBlocked = []`, `networkAttempts = 0`).

---

## 2. 11-Contract Real-Browser Pre/Post-Redesign Verification

- **Fixture App:** `redesign-functional-fixture` (`styles.css` + `App.tsx`, lowered directly from the on-disk TSX AST via `@babel/parser` and Node `stripTypeScriptTypes` so pre- and post-redesign runs execute the live component source).
- **Pre-Redesign Static Analysis (`analyzeCodebase`):** Detected `react`, `tailwind-v4`, `css-variables`, `5` CSS tokens, `>= 10` React hooks, `>= 10` event handlers, and `>= 15` `data-testid` hooks.
- **Negative AST Invariance Gate Checks (before any disk write):**
  - Dropping `onClick={handleProtectedAction}` -> rejected (`code === "invariance-violated"`).
  - Removing `useState(true)` hook call -> rejected (`code === "invariance-violated"`).
  - Altering `data-testid="submit-entry"` -> rejected (`code === "invariance-violated"`).
- **Applied Multi-Tier Redesign Plans:**
  - **Run 1 (Tier 1 CSS Tokens + Tier 2 JSX Class Replacements):** Updated `--bg-surface` (`#f5f5f4`), `--accent-primary` (`#0f766e`), `--radius-card` (`16px`) in `styles.css` and `p-4 -> p-6`, `bg-slate-50 -> bg-stone-50`, `bg-blue-600 -> bg-teal-700`, `rounded-md -> rounded-2xl` in `App.tsx` (`2` files patched).
  - **Run 2 (Tier 3 AST-Verified Structural Styling Patch):** Added inline visual header styling (`letterSpacing: "0.01em"`, `borderBottomWidth: "2px"`) via `explicitPatches` on `App.tsx`.
- **Browser Assertions (`Edge`, `1280x800`, 3-layer egress containment):**
  - Confirmed computed `--accent-primary` updated from `#2563eb` to `#0f766e`, `.app-shell` class updated to `rounded-2xl`, and header `letterSpacing` updated to `0.01em`.
  - Confirmed `cdpBlocked` egress count = `0` and browser runtime/`console.error` count = `0`.
  - Confirmed reverse rollback (`Run 2` then `Run 1`) restored both `styles.css` and `App.tsx` to exact pre-redesign SHA-256 digests (`0` diff bytes).

### 11 Interactive Runtime Contracts Matrix

| # | Runtime Contract | Pre-Redesign Browser Check | Post-Redesign Browser Check (Tier 1+2+3) |
| --- | --- | --- | --- |
| 1 | Client view/route navigation (`overview` / `ledger` / `settings`) | PASS | PASS |
| 2 | Form validation rejection & valid entry submission | PASS | PASS |
| 3 | Async API fetch on mount (`GET /api/ledger` -> `Loaded 4`) | PASS | PASS |
| 4 | Auth session gate (`Signed In` -> `Approved` vs `Signed Out` -> `Sign in required`) | PASS | PASS |
| 5 | Modal open, draft input, `Escape` close & state reset | PASS | PASS |
| 6 | Live search filter, column amount sort, & pagination (`1/2` <-> `2/2`) | PASS | PASS |
| 7 | Persistent `localStorage` compact-mode preference across real page reload | PASS | PASS |
| 8 | Global keyboard shortcut (`Alt+K` opens command palette, `Escape` closes) | PASS | PASS |
| 9 | Drag-and-drop ledger row reorder (`dragstart` / `dragover` / `drop`) | PASS | PASS |
| 10 | Serialized JSON payload export (`data-clipboard-payload`, `count: 5`) | PASS | PASS |
| 11 | Async error recovery (`POST /api/flaky` 503 error -> Retry -> 200 `ok:2`) | PASS | PASS |

---

## 3. Isolated 6-Application Dogfooding Results

Each application was evaluated in a transient isolated source-only copy using the shared anonymization convention established in [DOGFOODING_2026-11-27.md](./DOGFOODING_2026-11-27.md) (no local workstation paths or proprietary repository identifiers committed).

### Exact `planRedesign` Transformation Inputs Applied

- **Tier 1 (`cssTokenUpdates`):** Selected up to `3` discovered CSS custom properties per workspace from `analyzeCodebase().tokens`:
  - `app-gamma-web`: `{ "--app-scrollbar-width": "12px", "--control-radius": "0.75rem", "--sidebar-content-inset": "0.75rem" }`
  - `app-alpha`: `{ "--background": "215 28% 17%", "--foreground": "215 28% 17%", "--muted": "215 28% 17%" }`
  - `app-epsilon`: `{ "--bg": "#0f766e", "--bg-elevated": "#0f766e", "--bg-surface": "#0f766e" }` (updates `9` CSS custom property declarations across `src/app/globals.css`)
  - `app-delta`: `{ "--offline-background": "#0f766e", "--offline-foreground": "#0f766e", "--offline-muted": "#0f766e" }`
  - `app-zeta`: `{ "--bg": "#0f766e", "--surface-2": "#0f766e", "--line": "#0f766e" }`
  - `app-eta`: `{ "--bg": "#0f766e", "--bg-glow": "#0f766e", "--panel": "#0f766e" }` (updates `6` CSS custom property declarations in `apps/dashboard/public/styles.css`)
- **Tier 2 (`jsxClassReplacements`):** Up to `3` matching Tailwind utility replacements discovered in each workspace's `.tsx`/`.jsx` files from candidate map `{ "rounded-md": "rounded-xl", "rounded-lg": "rounded-2xl", "p-4": "p-5", "p-6": "p-7", "gap-4": "gap-5", "gap-2": "gap-3", "shadow-sm": "shadow-md" }` -> matched `{ "rounded-md": "rounded-xl", "rounded-lg": "rounded-2xl", "p-4": "p-5" }` in `app-gamma-web`, `app-alpha`, and `app-delta`, and `{}` (empty, Tier 1 CSS only) in non-Tailwind targets `app-epsilon`, `app-zeta`, and `app-eta`.

| Anonymized Target | Copied / Scanned Files | Detected Frameworks & Styling | Discovered Metrics (`cssTokens` / `hooks` / `handlers` / `testIds`) | Plan Applied | Invariance & Parser Verification | Reverse SHA-256 Rollback |
| --- | --- | --- | --- | --- | --- | --- |
| `app-gamma-web` | `1840` / `600` (scan cap) | `react-vite` · `css-variables`, `tailwind-v4` | `647` / `1051` / `613` / `4` | `16` files (`1` Tier 1 CSS + `15` Tier 2 TSX) | `1/1` CSS invariance + `15/15` AST invariance & `@babel/parser` PASS | **PASS** (`0` mismatches) |
| `app-alpha` | `1185` / `600` (scan cap) | `nextjs`, `react` · `css-modules`, `css-variables`, `tailwind-v3` | `60` / `955` / `621` / `0` | `64` files (`1` Tier 1 CSS + `63` Tier 2 TSX, patch cap) | `1/1` CSS invariance + `63/63` AST invariance & `@babel/parser` PASS | **PASS** (`0` mismatches) |
| `app-epsilon` | `44` / `38` | `nextjs`, `react` · `css-variables` | `43` / `14` / `7` / `0` | `1` file (`src/app/globals.css`, Tier 1 CSS) | `1/1` CSS invariance PASS | **PASS** (`0` mismatches) |
| `app-delta` | `2883` / `600` (scan cap) | `react-vite` · `css-variables`, `tailwind-v4` | `1871` / `2329` / `1995` / `205` | `64` files (`1` Tier 1 CSS + `63` Tier 2 TSX, patch cap) | `1/1` CSS invariance + `63/63` AST invariance & `@babel/parser` PASS | **PASS** (`0` mismatches) |
| `app-zeta` | `166` / `164` | `react`, `astro` · `css-variables` | `42` / `431` / `418` / `0` | `1` file (`src/styles/global.css`, Tier 1 CSS) | `1/1` CSS invariance PASS | **PASS** (`0` mismatches) |
| `app-eta` | `149` / `109` | `static-html` · `css-variables` | `38` / `0` / `0` / `0` | `1` file (`apps/dashboard/public/styles.css`, Tier 1 CSS) | `1/1` CSS invariance PASS | **PASS** (`0` mismatches) |

### Operational Notes Observed Across the 6 Codebases

- **Aggregate Patches Verified:** `147` files patched across all `6` isolated workspaces (`6` Tier 1 CSS stylesheets + `141` Tier 2 TSX/JSX component files), with `100%` passing CSS/AST invariance checks, `141/141` parsing cleanly with `@babel/parser`, and `6/6` rolling back with `0` SHA-256 byte mismatches.
- **Bounded Scanning & Batch Caps Behaved as Designed:** Large monorepo apps (`app-gamma-web`, `app-alpha`, `app-delta`) cleanly enforced `REDESIGN_LIMITS.maxScanFiles` (`600`) and `REDESIGN_LIMITS.maxPatchFiles` (`64`) without timeout or OOM, and non-Tailwind codebases (`app-epsilon`, `app-zeta`, `app-eta`) applied Tier 1 CSS custom-property redesigns cleanly.
- **No Unhandled Failures:** Zero `StudioError` exceptions or partial-write failures occurred across the 6-app suite.
