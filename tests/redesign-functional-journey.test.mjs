import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse as parseModule } from "@babel/parser";

import {
  analyzeCodebase,
  applyRedesignPlan,
  planRedesign,
  rollbackRedesign,
  verifyFunctionalInvariance,
} from "../packages/studio-host/src/index.ts";
import { discoverBrowser, withContainedBrowser } from "../packages/vision/src/index.mjs";
import { findBrowser } from "./support/browser.mjs";

const FIXTURE_DIR = new URL("./fixtures/redesign-functional-app/", import.meta.url);
const sha256 = (s) => createHash("sha256").update(s, "utf8").digest("hex");

function normalizeJsxText(raw) {
  const lines = raw.replace(/\r\n/gu, "\n").split("\n");
  let nonEmpty = 0;
  for (const line of lines) {
    if (line.trim() !== "") nonEmpty += 1;
  }
  if (nonEmpty === 0) return "";
  return raw.replace(/\s+/gu, " ");
}

function jsxNameToCode(node) {
  if (!node) return '"div"';
  if (node.type === "JSXIdentifier") {
    return /^[a-z]/u.test(node.name) ? JSON.stringify(node.name) : node.name;
  }
  if (node.type === "JSXMemberExpression") {
    return `${jsxNameToCode(node.object)}.${node.property.name}`;
  }
  return '"div"';
}

function jsxAttrName(attr) {
  if (!attr?.name) return "";
  if (attr.name.type === "JSXIdentifier") return attr.name.name;
  return `${attr.name.namespace.name}:${attr.name.name.name}`;
}

function lowerSlice(src, sliceStart, sliceEnd, allJsxNodes) {
  const topLevel = allJsxNodes
    .filter((n) => n.start >= sliceStart && n.end <= sliceEnd)
    .filter((n, _i, arr) => !arr.some((other) => other !== n && other.start <= n.start && other.end >= n.end))
    .sort((a, b) => a.start - b.start);
  let out = "";
  let cursor = sliceStart;
  for (const node of topLevel) {
    out += src.slice(cursor, node.start);
    out += emitJsxNode(src, node, allJsxNodes);
    cursor = node.end;
  }
  out += src.slice(cursor, sliceEnd);
  return out;
}

function emitJsxNode(src, node, allJsxNodes) {
  if (node.type === "JSXFragment") {
    const kids = emitChildren(src, node.children, allJsxNodes);
    return `h("__frag__", null${kids ? `, ${kids}` : ""})`;
  }
  const tag = jsxNameToCode(node.openingElement.name);
  const propParts = [];
  for (const attr of node.openingElement.attributes ?? []) {
    if (attr.type === "JSXSpreadAttribute") {
      propParts.push(`...${lowerSlice(src, attr.argument.start, attr.argument.end, allJsxNodes)}`);
    } else if (attr.type === "JSXAttribute") {
      const key = JSON.stringify(jsxAttrName(attr));
      if (!attr.value) {
        propParts.push(`${key}: true`);
      } else if (attr.value.type === "StringLiteral") {
        propParts.push(`${key}: ${JSON.stringify(attr.value.value)}`);
      } else if (attr.value.type === "JSXExpressionContainer" && attr.value.expression.type !== "JSXEmptyExpression") {
        propParts.push(`${key}: ${lowerSlice(src, attr.value.expression.start, attr.value.expression.end, allJsxNodes)}`);
      }
    }
  }
  const propsCode = propParts.length > 0 ? `{ ${propParts.join(", ")} }` : "null";
  const kids = emitChildren(src, node.children, allJsxNodes);
  return `h(${tag}, ${propsCode}${kids ? `, ${kids}` : ""})`;
}

function emitChildren(src, children, allJsxNodes) {
  const parts = [];
  for (const child of children ?? []) {
    if (child.type === "JSXText") {
      const text = normalizeJsxText(child.value);
      if (text !== "" && text !== " ") parts.push(JSON.stringify(text));
    } else if (child.type === "JSXExpressionContainer") {
      if (child.expression.type !== "JSXEmptyExpression") {
        parts.push(lowerSlice(src, child.expression.start, child.expression.end, allJsxNodes));
      }
    } else if (child.type === "JSXElement" || child.type === "JSXFragment") {
      parts.push(emitJsxNode(src, child, allJsxNodes));
    }
  }
  return parts.join(", ");
}

/**
 * Compile the real on-disk App.tsx source into standard browser ESM using @babel/parser +
 * node:module stripTypeScriptTypes so pre-redesign and post-redesign browser runs execute the exact TSX AST.
 */
function compileTsxToBrowserModule(tsxSource) {
  const ast = parseModule(tsxSource, { sourceType: "module", plugins: ["typescript", "jsx"] });
  const jsxNodes = [];
  const stack = [ast.program];
  while (stack.length > 0) {
    const n = stack.pop();
    if (!n || typeof n !== "object") continue;
    if (n.type === "JSXElement" || n.type === "JSXFragment") {
      jsxNodes.push(n);
    }
    for (const k of Object.keys(n)) {
      if (k === "loc" || k === "start" || k === "end" || k === "extra" || k === "comments") continue;
      const v = n[k];
      if (Array.isArray(v)) {
        for (const item of v) if (item && typeof item === "object" && typeof item.type === "string") stack.push(item);
      } else if (v && typeof v === "object" && typeof v.type === "string") {
        stack.push(v);
      }
    }
  }
  let loweredTs = lowerSlice(tsxSource, 0, tsxSource.length, jsxNodes);
  loweredTs = loweredTs.replace(
    /import\s*\{[^}]*\}\s*from\s*["']react["'];?/u,
    "const { useEffect, useState, h } = window.__NINERR_RT__;",
  );
  return stripTypeScriptTypes(loweredTs, { mode: "strip" });
}

const RUNTIME_SCRIPT = `
(() => {
  const slots = [];
  let hookCursor = 0;
  let rootEl = null;
  let RootComp = null;
  let renderQueued = false;
  let pendingEffects = [];

  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    queueMicrotask(() => {
      renderQueued = false;
      renderNow();
    });
  }

  function h(tag, props, ...children) {
    return { tag, props: props || {}, children };
  }

  function appendChild(parent, item) {
    if (item === null || item === undefined || item === false || item === true) return;
    if (Array.isArray(item)) {
      for (const sub of item) appendChild(parent, sub);
      return;
    }
    if (typeof item === "string" || typeof item === "number") {
      parent.appendChild(document.createTextNode(String(item)));
      return;
    }
    if (item.tag === "__frag__") {
      for (const sub of item.children) appendChild(parent, sub);
      return;
    }
    const el = document.createElement(item.tag);
    for (const [key, val] of Object.entries(item.props || {})) {
      if (key === "key" || val === undefined || val === null) continue;
      if (key === "className") {
        el.className = String(val);
      } else if (key === "style" && typeof val === "object") {
        Object.assign(el.style, val);
      } else if (key === "value") {
        el.value = String(val);
      } else if (key === "draggable") {
        el.draggable = Boolean(val);
      } else if (key.startsWith("on") && typeof val === "function") {
        const evt = key.slice(2).toLowerCase();
        if (evt === "change" && (item.tag === "input" || item.tag === "textarea" || item.tag === "select")) {
          el.addEventListener("input", val);
          el.addEventListener("change", val);
        } else {
          el.addEventListener(evt, val);
        }
      } else if (typeof val === "boolean") {
        el.setAttribute(key, val ? "true" : "false");
      } else {
        el.setAttribute(key, String(val));
      }
    }
    for (const sub of item.children) appendChild(el, sub);
    parent.appendChild(el);
  }

  function renderNow() {
    if (!rootEl || !RootComp) return;
    const active = document.activeElement;
    const activeId = active && active.getAttribute ? active.getAttribute("data-testid") : null;
    const selStart = active && typeof active.selectionStart === "number" ? active.selectionStart : null;

    hookCursor = 0;
    pendingEffects = [];
    const tree = RootComp();
    rootEl.replaceChildren();
    appendChild(rootEl, tree);

    if (activeId) {
      const target = rootEl.querySelector('[data-testid="' + CSS.escape(activeId) + '"]');
      if (target && typeof target.focus === "function") {
        target.focus();
        if (selStart !== null && typeof target.setSelectionRange === "function" && target.type !== "number") {
          try { target.setSelectionRange(selStart, selStart); } catch {}
        }
      }
    }
    for (const eff of pendingEffects) eff();
  }

  function useState(initial) {
    const idx = hookCursor++;
    if (slots[idx] === undefined) {
      slots[idx] = typeof initial === "function" ? initial() : initial;
    }
    const setState = (updater) => {
      const next = typeof updater === "function" ? updater(slots[idx]) : updater;
      if (!Object.is(next, slots[idx])) {
        slots[idx] = next;
        scheduleRender();
      }
    };
    return [slots[idx], setState];
  }

  function useEffect(effect, deps) {
    const idx = hookCursor++;
    const prev = slots[idx];
    const changed = !prev || !deps || deps.length !== prev.deps?.length || deps.some((d, i) => !Object.is(d, prev.deps[i]));
    if (changed) {
      pendingEffects.push(() => {
        if (typeof prev?.cleanup === "function") prev.cleanup();
        const cleanup = effect();
        slots[idx] = { deps, cleanup };
      });
    }
  }

  const errors = [];
  window.addEventListener("error", (ev) => errors.push(String(ev.error || ev.message || ev)));
  window.addEventListener("unhandledrejection", (ev) => errors.push(String(ev.reason || ev)));
  const origConsoleError = console.error.bind(console);
  console.error = (...args) => {
    errors.push(args.map(String).join(" "));
    origConsoleError(...args);
  };

  window.__NINERR_RT__ = {
    errors,
    h,
    useState,
    useEffect,
    mount(Comp, el) {
      RootComp = Comp;
      rootEl = el;
      renderNow();
    },
  };
})();
`;

async function startFixtureServer(workDir, state) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (url.pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Redesign E2E</title>
  <link rel="stylesheet" href="/styles.css" />
  <script src="/runtime.js"></script>
</head>
<body>
  <div id="root"></div>
  <script type="module">
    try {
      const { App } = await import("/app.js?v=" + Date.now());
      window.__NINERR_RT__.mount(App, document.getElementById("root"));
    } catch (err) {
      window.__NINERR_RT__.errors.push(err?.stack || String(err));
    }
  </script>
</body>
</html>`);
      return;
    }
    if (url.pathname === "/styles.css") {
      res.writeHead(200, { "content-type": "text/css; charset=utf-8", "cache-control": "no-store" });
      res.end(readFileSync(join(workDir, "styles.css"), "utf8"));
      return;
    }
    if (url.pathname === "/runtime.js") {
      res.writeHead(200, { "content-type": "application/javascript; charset=utf-8" });
      res.end(RUNTIME_SCRIPT);
      return;
    }
    if (url.pathname === "/app.js") {
      const compiled = compileTsxToBrowserModule(readFileSync(join(workDir, "App.tsx"), "utf8"));
      res.writeHead(200, { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" });
      res.end(compiled);
      return;
    }
    if (url.pathname === "/api/ledger") {
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({
        entries: [
          { id: "r1", title: "Alpha Wire", amount: 300 },
          { id: "r2", title: "Beta Payout", amount: 100 },
          { id: "r3", title: "Gamma Refund", amount: 400 },
          { id: "r4", title: "Delta Settlement", amount: 200 },
        ],
      }));
      return;
    }
    if (url.pathname === "/api/flaky" && req.method === "POST") {
      state.flakyCalls += 1;
      if (state.flakyCalls === 1) {
        res.writeHead(503, { "content-type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "transient outage" }));
      } else {
        res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, attempt: state.flakyCalls }));
      }
      return;
    }
    res.writeHead(404).end("Not Found");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  return { server, origin: `http://127.0.0.1:${addr.port}` };
}

async function evalJson(session, expr) {
  const res = await session.send("Runtime.evaluate", {
    expression: `Promise.resolve().then(() => (${expr}))`,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(`Browser eval threw: ${JSON.stringify(res.exceptionDetails)}`);
  }
  return res.result?.value;
}

async function waitForExpr(session, expr, timeoutMs = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const errs = await evalJson(session, `window.__NINERR_RT__?.errors || []`);
    if (Array.isArray(errs) && errs.length > 0) {
      throw new Error(`Browser page errors: ${errs.join(" | ")}`);
    }
    if (await evalJson(session, `Boolean(${expr})`)) return true;
    await new Promise((r) => setTimeout(r, 40));
  }
  const domSnap = await evalJson(session, `document.getElementById("root")?.innerHTML?.slice(0, 400) || ""`);
  throw new Error(`Timed out waiting for browser condition: ${expr} (root=${domSnap})`);
}

async function verifyAll11Contracts(session, origin) {
  const click = async (testId) => {
    await evalJson(session, `(() => { const el = document.querySelector('[data-testid="${testId}"]'); if (!el) throw new Error('missing ${testId}'); el.click(); return true; })()`);
  };
  const setInput = async (testId, val) => {
    await evalJson(session, `(() => {
      const el = document.querySelector('[data-testid="${testId}"]');
      if (!el) throw new Error('missing ${testId}');
      el.value = ${JSON.stringify(val)};
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
  };

  // Contract 3: Async API fetch populated 4 initial entries.
  await waitForExpr(session, `document.querySelector('[data-testid="ledger-loaded"]')?.textContent === "Loaded 4"`);

  // Contract 1: Multi-route / view navigation.
  await click("nav-ledger");
  await waitForExpr(session, `document.querySelector('[data-testid="active-route"]')?.getAttribute("data-route") === "ledger"`);
  await click("nav-settings");
  await waitForExpr(session, `document.querySelector('[data-testid="active-route"]')?.getAttribute("data-route") === "settings"`);
  await click("nav-overview");
  await waitForExpr(session, `document.querySelector('[data-testid="active-route"]')?.getAttribute("data-route") === "overview"`);

  // Contract 4: Auth session gate.
  await click("protected-action-btn");
  await waitForExpr(session, `document.querySelector('[data-testid="protected-result"]')?.textContent === "Approved 4 entries"`);
  await click("auth-toggle-btn");
  await click("protected-action-btn");
  await waitForExpr(session, `document.querySelector('[data-testid="protected-result"]')?.textContent === "Sign in required"`);
  await click("auth-toggle-btn");

  // Contract 11: Async error recovery (/api/flaky fails on attempt 1, succeeds on attempt 2).
  await click("sync-flaky-btn");
  await waitForExpr(session, `document.querySelector('[data-testid="retry-flaky-btn"]') !== null`);
  await click("retry-flaky-btn");
  await waitForExpr(session, `document.querySelector('[data-testid="flaky-status"]')?.textContent === "ok:2"`);

  // Contract 5: Modal open + Escape close + state reset.
  await click("open-modal-btn");
  await waitForExpr(session, `document.querySelector('[data-testid="detail-modal"]') !== null`);
  await setInput("modal-note-input", "transient note");
  await evalJson(session, `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; })()`);
  await waitForExpr(session, `document.querySelector('[data-testid="detail-modal"]') === null`);
  await click("open-modal-btn");
  const resetVal = await evalJson(session, `document.querySelector('[data-testid="modal-note-input"]')?.value`);
  assert.equal(resetVal, "");
  await evalJson(session, `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; })()`);

  // Contract 8: Keyboard shortcut (Alt+K opens command palette, Escape closes).
  await evalJson(session, `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', altKey: true, bubbles: true })); return true; })()`);
  await waitForExpr(session, `document.querySelector('[data-testid="cmd-palette"]') !== null`);
  await evalJson(session, `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; })()`);
  await waitForExpr(session, `document.querySelector('[data-testid="cmd-palette"]') === null`);

  // Navigate to Ledger for Contracts 2, 9, 6, 10.
  await click("nav-ledger");
  await waitForExpr(session, `document.querySelector('[data-testid="ledger-list"]') !== null`);

  // Contract 2: Form validation rejection + valid submit.
  await click("submit-entry");
  await waitForExpr(session, `document.querySelector('[data-testid="form-error"]') !== null`);
  await setInput("input-title", "Audit Fee");
  await setInput("input-amount", "250");
  await click("submit-entry");
  await waitForExpr(session, `document.querySelector('[data-testid="form-error"]') === null && document.querySelector('[data-testid="page-indicator"]')?.textContent === "1/2"`);

  // Contract 9: Drag-and-drop row reorder.
  const beforeDrag = await evalJson(session, `[...document.querySelectorAll('[data-testid="ledger-row"]')].map(e => e.getAttribute('data-row-id'))`);
  assert.deepEqual(beforeDrag, ["r1", "r2", "r3"]);
  await evalJson(session, `(() => {
    const list = [...document.querySelectorAll('[data-testid="ledger-row"]')];
    const dt = new DataTransfer();
    list[1].dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    list[0].dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
    list[0].dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    return true;
  })()`);
  await waitForExpr(session, `[...document.querySelectorAll('[data-testid="ledger-row"]')][0]?.getAttribute('data-row-id') === "r2"`);

  // Contract 6: Pagination + column sort + search filter.
  await click("page-next-btn");
  await waitForExpr(session, `document.querySelector('[data-testid="page-indicator"]')?.textContent === "2/2"`);
  await click("page-prev-btn");
  await click("sort-amount-btn");
  await waitForExpr(session, `document.querySelector('[data-testid="sort-amount-btn"]')?.textContent.includes("asc")`);
  const sortedFirst = await evalJson(session, `document.querySelector('[data-testid="ledger-row"] strong')?.textContent`);
  assert.equal(sortedFirst, "100");
  await setInput("search-input", "Alpha");
  await waitForExpr(session, `document.querySelectorAll('[data-testid="ledger-row"]').length === 1`);
  await setInput("search-input", "");

  // Contract 10: Export JSON payload.
  await click("export-payload-btn");
  await waitForExpr(session, `document.querySelector('[data-testid="clipboard-status"]')?.textContent === "exported"`);
  const payload = JSON.parse(await evalJson(session, `document.querySelector('[data-testid="clipboard-status"]')?.getAttribute("data-clipboard-payload")`));
  assert.equal(payload.count, 5);

  // Contract 7: Persistent localStorage preference across real page reload.
  await click("nav-settings");
  await waitForExpr(session, `document.querySelector('[data-testid="compact-toggle"]')?.getAttribute("aria-pressed") === "false"`);
  await click("compact-toggle");
  await waitForExpr(session, `document.querySelector('[data-testid="compact-toggle"]')?.getAttribute("aria-pressed") === "true"`);
  await session.navigate(origin);
  await click("nav-settings");
  await waitForExpr(session, `document.querySelector('[data-testid="compact-toggle"]')?.getAttribute("aria-pressed") === "true"`);
  const hasCompactClass = await evalJson(session, `document.querySelector('[data-testid="app-shell"]')?.className.includes("compact-mode")`);
  assert.equal(hasCompactClass, true);
  assert.deepEqual(await evalJson(session, `window.__NINERR_RT__?.errors || []`), []);
}

test("analyzeCodebase and negative AST invariance gates reject handler, hook, and testid mutations", () => {
  const workDir = realpathSync(mkdtempSync(join(tmpdir(), "ninerr-redesign-ast-")));
  try {
    cpSync(FIXTURE_DIR, workDir, { recursive: true });
    const origApp = readFileSync(join(workDir, "App.tsx"), "utf8");

    const analysis = analyzeCodebase(workDir);
    assert.ok(analysis.frameworks.includes("react"));
    assert.ok(analysis.styling.includes("tailwind-v4"));
    assert.ok(analysis.styling.includes("css-variables"));
    assert.equal(analysis.counts.cssTokens, 5);
    assert.ok(analysis.counts.hooks >= 10);
    assert.ok(analysis.counts.handlers >= 10);
    assert.ok(analysis.counts.testIds >= 15);

    // Negative AST invariance gates block handler, hook, and testid tampering before writes.
    assert.throws(
      () => planRedesign(workDir, { explicitPatches: [{ file: "App.tsx", afterContent: origApp.replace("onClick={handleProtectedAction}", "") }] }),
      (e) => e?.code === "invariance-violated",
    );
    assert.throws(
      () => planRedesign(workDir, { explicitPatches: [{ file: "App.tsx", afterContent: origApp.replace('const [signedIn, setSignedIn] = useState(true);', "const signedIn = true; const setSignedIn = () => {};") }] }),
      (e) => e?.code === "invariance-violated",
    );
    assert.throws(
      () => planRedesign(workDir, { explicitPatches: [{ file: "App.tsx", afterContent: origApp.replace('data-testid="submit-entry"', 'data-testid="tampered"') }] }),
      (e) => e?.code === "invariance-violated",
    );
  } finally {
    rmSync(workDir, { recursive: true, force: true, maxRetries: 5 });
  }
});

test("Redesign Engine preserves all 11 interactive runtime contracts pre- and post-redesign in real browser with exact SHA-256 rollback", { timeout: 120_000 }, async (t) => {
  const browserPath = discoverBrowser() ?? findBrowser();
  if (!browserPath) {
    if (process.platform === "win32" || process.env.CI === "true") {
      assert.fail("local Chromium/Edge browser is required on Windows and CI for E2E redesign verification");
    }
    t.skip("no local Chromium/Edge/Chrome browser detected on this host");
    return;
  }

  const workDir = realpathSync(mkdtempSync(join(tmpdir(), "ninerr-redesign-e2e-")));
  const journalDir = realpathSync(mkdtempSync(join(tmpdir(), "ninerr-redesign-e2e-j-")));
  const state = { flakyCalls: 0 };
  let srv = null;

  try {
    cpSync(FIXTURE_DIR, workDir, { recursive: true });
    const origCss = readFileSync(join(workDir, "styles.css"), "utf8");
    const origApp = readFileSync(join(workDir, "App.tsx"), "utf8");
    const origCssSha = sha256(origCss);
    const origAppSha = sha256(origApp);

    srv = await startFixtureServer(workDir, state);

    await withContainedBrowser({ browserPath, allowedOrigin: srv.origin }, async (session) => {
        await session.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
        await session.navigate(srv.origin);
        await evalJson(session, `(() => { localStorage.clear(); return true; })()`);
        await session.navigate(srv.origin);

        await verifyAll11Contracts(session, srv.origin);
        const beforeAccent = await evalJson(session, `getComputedStyle(document.documentElement).getPropertyValue("--accent-primary").trim()`);
        assert.equal(beforeAccent, "#2563eb");

        // Tier 1 (CSS tokens) + Tier 2 (JSX classes) redesign plan.
        const plan1 = planRedesign(workDir, {
          cssTokenUpdates: {
            "--bg-surface": "#f5f5f4",
            "--accent-primary": "#0f766e",
            "--radius-card": "16px",
          },
          jsxClassReplacements: {
            "p-4": "p-6",
            "bg-slate-50": "bg-stone-50",
            "bg-blue-600": "bg-teal-700",
            "rounded-md": "rounded-2xl",
          },
        });
        assert.equal(plan1.patches.length, 2);
        const applied1 = applyRedesignPlan(plan1, { journalDir });

        // Tier 3 visual style upgrade (header style elevation) gated by Whole-File AST Invariance.
        const afterRun1App = readFileSync(join(workDir, "App.tsx"), "utf8");
        const tier3App = afterRun1App.replace(
          '<header data-testid="app-header" className="p-6 bg-stone-50 border-slate-200">',
          '<header data-testid="app-header" className="p-6 bg-stone-50 border-slate-200" style={{ letterSpacing: "0.01em", borderBottomWidth: "2px" }}>',
        );
        assert.notEqual(tier3App, afterRun1App);
        assert.equal(verifyFunctionalInvariance(afterRun1App, tier3App, "App.tsx").ok, true);
        const plan2 = planRedesign(workDir, {
          explicitPatches: [{ file: "App.tsx", afterContent: tier3App, summary: "Add subtle header tracking and border weight" }],
        });
        const applied2 = applyRedesignPlan(plan2, { journalDir });

        // Reset mutable server/storage state, reload redesigned app, verify visual changes AND all 11 contracts.
        state.flakyCalls = 0;
        await evalJson(session, `(() => { localStorage.clear(); return true; })()`);
        await session.navigate(srv.origin);

        const afterAccent = await evalJson(session, `getComputedStyle(document.documentElement).getPropertyValue("--accent-primary").trim()`);
        const shellClass = await evalJson(session, `document.querySelector('[data-testid="app-shell"]')?.className`);
        const headerSpacing = await evalJson(session, `document.querySelector('[data-testid="app-header"]')?.style?.letterSpacing`);
        assert.equal(afterAccent, "#0f766e");
        assert.match(shellClass, /rounded-2xl/u);
        assert.equal(headerSpacing, "0.01em");

        await verifyAll11Contracts(session, srv.origin);
        assert.deepEqual(session.egressReport().cdpBlocked, []);

        // Roll back Tier 3 then Tier 1+2 and verify exact byte-for-byte SHA-256 restoration.
        rollbackRedesign({ workspaceRoot: workDir, journalDir, runId: applied2.runId });
        rollbackRedesign({ workspaceRoot: workDir, journalDir, runId: applied1.runId });
        assert.equal(sha256(readFileSync(join(workDir, "styles.css"), "utf8")), origCssSha);
        assert.equal(sha256(readFileSync(join(workDir, "App.tsx"), "utf8")), origAppSha);
    });
  } finally {
    if (srv?.server) await new Promise((resolve) => srv.server.close(resolve));
    rmSync(workDir, { recursive: true, force: true, maxRetries: 5 });
    rmSync(journalDir, { recursive: true, force: true, maxRetries: 5 });
  }
});
