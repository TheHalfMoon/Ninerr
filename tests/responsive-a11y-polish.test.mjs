import test from "node:test";
import assert from "node:assert/strict";
import { buildComponentOperations, getNinerrComponent } from "@ninerr/component-sources";
import { createDocument } from "@ninerr/document-model";
import { applyTransaction } from "@ninerr/history";
import { discoverBrowser, renderAndInspect, visionTelemetryFindings } from "@ninerr/vision";
import {
  COMPARATIVE_TASKS,
  exportHtml,
  runComparativeEvaluation,
  runDesignWorkflow,
} from "../packages/studio-host/src/index.ts";
import { renderComparativeTaskHtmlArtifacts } from "../packages/studio-host/src/comparative-eval.ts";

test("exported HTML base layer, landmark ordering, Arabic RTL isolation, and contextual copy meet v0.1.0 polish contracts", async () => {
  const staticCmp = await runComparativeEvaluation({ includeVision: false });
  assert.equal(staticCmp.summary.armB.totalDefects, 0, "all 14 Arm B tasks have zero static deterministic defects");
  assert.equal(staticCmp.summary.armB.meanAccessibilityScore, 100);
  assert.equal(staticCmp.summary.armB.rtlPassCount, 14);

  for (const task of COMPARATIVE_TASKS.filter((t) => t.kind === "greenfield")) {
    const rendered = await renderComparativeTaskHtmlArtifacts(task);
    const html = rendered.arms.armB;

    // 1. Export base reset preserves @layer ninerr-canvas and adds border-box + :focus-visible + reduced-motion.
    assert.match(html, /@layer ninerr-base \{/u);
    assert.match(html, /\*, \*::before, \*::after \{ box-sizing: border-box; \}/u);
    assert.match(html, /:focus-visible \{ outline: 2px solid var\(--accent-primary/u);
    assert.match(html, /@layer ninerr-canvas \{\nbody \{ margin: 0; font-family: system-ui, sans-serif; \}\n\}/u);

    // 2. Zero nested <main> elements anywhere (including rtl-app-shell).
    const mainMatches = html.match(/<main\b/giu) ?? [];
    assert.equal(mainMatches.length, 1, `${task.id} must have exactly one <main>, found ${mainMatches.length}`);

    // 3. Zero generic placeholder leftovers or hardcoded metric leaks.
    assert.equal(/Design Engine|Token Compiler|BYO Models|41 tokens compiled/iu.test(html), false, `${task.id} must not leak stock placeholder copy`);

    // 4. Navbar (<header>) always precedes the page <h1> when present.
    if (task.components[0] === "navbar") {
      const headerIdx = html.indexOf("<header");
      const h1Idx = html.indexOf("<h1");
      assert.ok(headerIdx !== -1 && h1Idx !== -1 && headerIdx < h1Idx, `${task.id}: <header> must precede <h1>`);
    }

    // 5. Only one <h1> per page (hero-section tasks must not duplicate hero-h1).
    const h1Count = (html.match(/<h1\b/giu) ?? []).length;
    assert.equal(h1Count, 1, `${task.id} must have exactly one <h1>, found ${h1Count}`);
  }

  // 6. AI chat flow places tool-call approval before the prompt composer.
  const aiChat = await renderComparativeTaskHtmlArtifacts(COMPARATIVE_TASKS.find((t) => t.id === "ai-chat-workspace"));
  const toolIdx = aiChat.arms.armB.indexOf("Confirmation required");
  const composerIdx = aiChat.arms.armB.indexOf("Follow-up instruction");
  assert.ok(toolIdx !== -1 && composerIdx !== -1 && toolIdx < composerIdx, "tool-call card precedes prompt composer");

  // 7. Arabic RTL workspace localizes chrome, enforces dir=rtl & letter-spacing: 0px, isolates LTR metrics, and omits nested <main>.
  const rtlArt = await renderComparativeTaskHtmlArtifacts(COMPARATIVE_TASKS.find((t) => t.id === "arabic-rtl-workspace"));
  const rtlHtml = rtlArt.arms.armB;
  assert.match(rtlHtml, /<html lang="ar-SA" dir="rtl">/u);
  assert.match(rtlHtml, /letter-spacing:\s*0px/u);
  assert.match(rtlHtml, /dir="ltr"[^>]*style="unicode-bidi: isolate"/u);
  assert.equal(/Audit the checkout|Prompt instruction/iu.test(rtlHtml), false, "Arabic RTL workspace must use localized Arabic chat/composer copy");

  // 8. runDesignWorkflow applies navbar-before-h1 and RTL chrome cleanly too.
  const ltrWf = await runDesignWorkflow({ productName: "Northline Ops", domain: "enterprise-saas", format: "html" });
  const ltrHtml = ltrWf.artifacts.html;
  assert.ok(ltrHtml.indexOf("<header") < ltrHtml.indexOf("<h1"), "workflow navbar precedes h1");
  assert.equal((ltrHtml.match(/<h1\b/giu) ?? []).length, 1, "workflow hero-section emits a single <h1>");

  const rtlWf = await runDesignWorkflow({ productName: "منصة الميزان", domain: "ai-workspace", locale: "ar-SA", direction: "rtl", format: "html" });
  assert.match(rtlWf.artifacts.html, /<html lang="ar-SA" dir="rtl">/u);
  assert.equal((rtlWf.artifacts.html.match(/<main\b/giu) ?? []).length, 1, "RTL workflow must not nest <main>");

  // 9. badge keeps compact self-sizing inside flex columns.
  let bDoc = createDocument({ id: "badge-box", name: "Badge" });
  const badgeOps = buildComponentOperations("badge", { idPrefix: "bd" });
  bDoc = applyTransaction(bDoc, { id: "tx-b", actor: "test", operations: badgeOps.operations }).document;
  const badgeHtml = exportHtml(bDoc, badgeOps.rootNodeId).html;
  assert.match(badgeHtml, /align-self:\s*flex-start/u);
  assert.match(badgeHtml, /width:\s*fit-content/u);
  assert.ok(getNinerrComponent("rtl-app-shell"));
});

test("real browser renders responsive viewports (375px & 320px), targets, contrast, and Arabic RTL cleanly with zero errors", { timeout: 120_000 }, async (t) => {
  const browserPath = discoverBrowser();
  if (!browserPath) {
    if (process.env.CI === "true") {
      assert.fail("CI must provide Chromium/Edge/Chrome for responsive regression verification");
    }
    t.skip("no local Chromium/Edge/Chrome browser installed on this host");
    return;
  }

  const targetTasks = [
    "saas-dashboard",
    "developer-tools",
    "ecommerce-storefront",
    "mobile-first-app",
    "analytics-observability",
    "creative-studio",
    "technical-docs",
    "arabic-rtl-workspace",
  ];

  for (const id of targetTasks) {
    const spec = COMPARATIVE_TASKS.find((entry) => entry.id === id);
    const rendered = await renderComparativeTaskHtmlArtifacts(spec);
    const inspected = await renderAndInspect({
      html: rendered.arms.armB,
      viewports: ["desktop", "mobile", "compact-mobile"],
      colorScheme: spec.themePreference === "dark" ? "dark" : "light",
      captureScreenshot: false,
      browserPath,
    });

    assert.equal(inspected.egress.cdpBlocked.length, 0, `${id} triggered unexpected network egress`);
    const findings = visionTelemetryFindings(inspected.captures);
    const errors = findings.filter((f) => f.severity === "error");
    assert.deepEqual(errors, [], `${id} real-browser vision errors: ${JSON.stringify(errors)}`);

    for (const capture of inspected.captures) {
      assert.equal(capture.telemetry.overflowPx, 0, `${id} overflowed at ${capture.viewport.id}: ${capture.telemetry.overflowPx}px`);
      assert.deepEqual(capture.telemetry.lowContrast, [], `${id} had low contrast at ${capture.viewport.id}: ${JSON.stringify(capture.telemetry.lowContrast)}`);
      const below24 = (capture.telemetry.smallTargets ?? []).filter((s) => s.threshold === 24);
      assert.deepEqual(below24, [], `${id} had <24px targets at ${capture.viewport.id}: ${JSON.stringify(below24)}`);
    }
  }
});
