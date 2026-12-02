# Redesign Engine Qualification & 6-App Dogfooding Evidence (2026-12-01)

## 1. Scope & Qualification Summary

This report records the independent qualification of `@ninerr/studio-host` redesign capabilities (`analyzeCodebase`, `planRedesign`, `applyRedesignPlan`, `rollbackRedesign`, `verifyCssTokenPatchInvariance`, and `verifyFunctionalInvariance`) across:

1. **Real-Browser 11-Contract Interactive Web App E2E Qualification** ([tests/redesign-functional-journey.test.mjs](../../tests/redesign-functional-journey.test.mjs) + [tests/fixtures/redesign-functional-app/](../../tests/fixtures/redesign-functional-app/App.tsx)) executed in headless Microsoft Edge via `@ninerr/vision` (`withContainedBrowser`).
2. **Isolated 6-Application Source Dogfooding Suite** executed offline against temporary copies under `D:\ninerr-tmp\dogfood-w3\` (source/config files only, `node_modules`/build outputs excluded, every isolated copy deleted immediately after byte-for-byte SHA-256 rollback verification).

All checks ran offline with zero network egress to external origins.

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
  - Confirmed `cdpBlocked` egress count = `0` and browser runtime error count = `0`.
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

Each application was evaluated in a transient isolated source-only copy (`<= 512 KB` per file; dependencies and build artifacts excluded). No live workspace files were touched.

| App Slug | Source Location | Copied / Scanned Files | Detected Frameworks & Styling | Discovered Metrics (`cssTokens` / `hooks` / `handlers` / `testIds`) | Plan Applied | Invariance & Parser Verification | Reverse SHA-256 Rollback |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `zain-web` | `<local-zain-app>` (`D:\Zain-Dev\apps\web`) | `1840` / `600` (scan cap) | `react-vite` · `css-variables`, `tailwind-v4` | `647` / `1051` / `613` / `4` | `16` files (`1` Tier 1 CSS + `15` Tier 2 TSX) | `1/1` CSS invariance + `15/15` AST invariance & `@babel/parser` PASS | **PASS** (`0` mismatches) |
| `docsign-web` | `<local-docsign-app>` (`1185` source files) | `1185` / `600` (scan cap) | `nextjs`, `react` · `css-modules`, `css-variables`, `tailwind-v3` | `60` / `955` / `621` / `0` | `64` files (`1` Tier 1 CSS + `63` Tier 2 TSX, patch cap) | `1/1` CSS invariance + `63/63` AST invariance & `@babel/parser` PASS | **PASS** (`0` mismatches) |
| `medscale-web` | `<local-medscale-app>` (`D:\MedScale\web`) | `44` / `38` | `nextjs`, `react` · `css-variables` | `43` / `14` / `7` / `0` | `1` file (`src/app/globals.css`, Tier 1 CSS) | `1/1` CSS invariance PASS | **PASS** (`0` mismatches) |
| `bostan-ui` | `<local-bostan-app>` (`D:\Bostan-desktop-20261110\ui`) | `2883` / `600` (scan cap) | `react-vite` · `css-variables`, `tailwind-v4` | `1871` / `2329` / `1995` / `205` | `64` files (`1` Tier 1 CSS + `63` Tier 2 TSX, patch cap) | `1/1` CSS invariance + `63/63` AST invariance & `@babel/parser` PASS | **PASS** (`0` mismatches) |
| `montral-web` | `<local-montral-app>` (`D:\Montral-engineering\apps\web`) | `166` / `164` | `react`, `astro` · `css-variables` | `42` / `431` / `418` / `0` | `1` file (`src/styles/global.css`, Tier 1 CSS) | `1/1` CSS invariance PASS | **PASS** (`0` mismatches) |
| `wispral-omalla` | `<local-omalla-app>` (`D:\Wispral-Master\Wispral\services\omalla`) | `149` / `109` | `static-html` · `css-variables` | `38` / `0` / `0` / `0` | `1` file (`apps/dashboard/public/styles.css`, Tier 1 CSS) | `1/1` CSS invariance PASS | **PASS** (`0` mismatches) |

### Operational Notes Observed Across the 6 Codebases

- **Aggregate Patches Verified:** `147` files patched across all `6` isolated workspaces (`6` Tier 1 CSS stylesheets + `141` Tier 2 TSX/JSX component files), with `100%` passing CSS/AST invariance checks, `141/141` parsing cleanly with `@babel/parser`, and `6/6` rolling back with `0` SHA-256 byte mismatches.
- **Bounded Scanning & Batch Caps Behaved as Designed:** Large monorepo apps (`zain-web`, `docsign-web`, `bostan-ui`) cleanly enforced `REDESIGN_LIMITS.maxScanFiles` (`600`) and `REDESIGN_LIMITS.maxPatchFiles` (`64`) without timeout or OOM, and non-Tailwind codebases (`medscale-web`, `montral-web`, `wispral-omalla`) applied Tier 1 CSS custom-property redesigns cleanly.
- **No Unhandled Failures:** Zero `StudioError` exceptions or partial-write failures occurred across the 6-app suite.
