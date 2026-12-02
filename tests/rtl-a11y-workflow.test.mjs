import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { NINERR_COMPONENTS, buildComponentOperations } from "@ninerr/component-sources";
import {
  ACCESSIBILITY_RULES,
  WCAG_AUDIT_SCOPE,
  auditAccessibility,
} from "@ninerr/design-assurance";
import {
  ARCHETYPE_IDS,
  OFFICIAL_SKILLS,
  evaluateTaste,
  isRtlBrief,
  planDesignDirections,
} from "@ninerr/design-intelligence";
import {
  BRIEF_DIRECTIONS,
  briefProblem,
  createDocument,
  newDesignSystemProps,
  setDesignBrief,
} from "@ninerr/document-model";
import { applyTransaction } from "@ninerr/history";
import { openProject } from "@ninerr/persistence";
import { buildCritiqueReport, improveDesignInMemory } from "@ninerr/vision";
import {
  WORKFLOW_STAGES,
  exportHtml,
  runCliCommand,
  runDesignWorkflow,
} from "../packages/studio-host/src/index.ts";

function withTempDir(run) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "ninerr-w2-")));
  const finish = () => rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  try {
    const res = run(dir);
    if (res && typeof res.then === "function") return res.finally(finish);
    finish();
    return res;
  } catch (error) {
    finish();
    throw error;
  }
}

const commit = (doc, operations, seq = 1) => applyTransaction(doc, {
  id: `w2-tx-${seq}`,
  actor: "ninerr-test",
  actorKind: "user",
  intent: "Wave 2 qualification edit",
  timestamp: "2026-12-02T00:00:00.000Z",
  operations,
}).document;

test("schema-v2 locale/direction, 10th archetype ai-workspace, RTL typography, and 22 skills work cleanly", () => {
  assert.deepEqual(BRIEF_DIRECTIONS, ["ltr", "rtl", "auto"]);
  assert.equal(briefProblem({ productName: "منصة الذكاء", domain: "ai-workspace", locale: "ar-SA", direction: "rtl" }), null);
  assert.notEqual(briefProblem({ productName: "App", domain: "ai-workspace", locale: "invalid_locale!" }), null);
  assert.notEqual(briefProblem({ productName: "App", domain: "ai-workspace", direction: "sideways" }), null);

  assert.equal(ARCHETYPE_IDS.length, 10);
  assert.ok(ARCHETYPE_IDS.includes("ai-workspace"));
  assert.equal(OFFICIAL_SKILLS.length, 22);
  for (const id of ["arabic-rtl-design", "ai-chat-and-agent-ui", "end-to-end-product-workflow"]) {
    assert.ok(OFFICIAL_SKILLS.some((s) => s.id === id), `missing skill ${id}`);
  }

  assert.equal(isRtlBrief({ locale: "ar-EG" }), true);
  assert.equal(isRtlBrief({ locale: "en-US", direction: "rtl" }), true);
  assert.equal(isRtlBrief({ locale: "ar-SA", direction: "ltr" }), false);

  const rtlPlan = planDesignDirections({
    productName: "لوحة الذكاء الاصطناعي",
    domain: "ai-workspace",
    locale: "ar-SA",
    direction: "rtl",
  });
  assert.equal(rtlPlan.directions.length, 3);
  const headingToken = rtlPlan.directions[0].tokens.find((t) => t.name === "--font-heading");
  assert.match(headingToken.light, /IBM Plex Sans Arabic|Noto Sans Arabic/u);
});

test("expanded accessibility rules catch keyboard/focus/dialog defects and report explicit WCAG_AUDIT_SCOPE", () => {
  assert.equal(WCAG_AUDIT_SCOPE.certificationClaim, false);
  assert.ok(ACCESSIBILITY_RULES["a11y/positive-tabindex"]);
  assert.ok(ACCESSIBILITY_RULES["a11y/focus-suppressed"]);
  assert.ok(ACCESSIBILITY_RULES["a11y/dialog-semantics"]);
  assert.ok(ACCESSIBILITY_RULES["a11y/interactive-role-keyboard"]);

  const tree = {
    tag: "main",
    attributes: {},
    children: [
      { tag: "button", attributes: { tabindex: "3" }, text: "Save", style: "outline: none", children: [] },
      { tag: "aside", attributes: { role: "dialog" }, children: [] },
      { tag: "div", attributes: { role: "button", "aria-label": "Close" }, children: [] },
    ],
  };
  const audit = auditAccessibility(tree);
  const found = audit.findings.map((f) => f.ruleId).sort();
  assert.deepEqual(found, [
    "a11y/dialog-semantics",
    "a11y/focus-suppressed",
    "a11y/interactive-role-keyboard",
    "a11y/positive-tabindex",
  ]);
});

test("RTL Taste detects physical CSS, Arabic letter-spacing, clipping, and mixed bidi; improveDesign repairs cleanly", async () => {
  let doc = createDocument({
    id: "doc-rtl-fix",
    name: "RTL Audit",
    nodes: [
      { id: "ds-main", type: "design-system", props: newDesignSystemProps() },
      {
        id: "frame-root",
        type: "frame",
        props: {
          tag: "main",
          attributes: { dir: "rtl", lang: "ar" },
          style: {
            "background-color": "#ffffff",
            color: "#0f172a",
            "padding-left": "24px",
            "margin-right": "16px",
            "text-align": "left",
          },
        },
        children: ["arabic-heading", "mixed-copy", "clipped-copy"],
      },
      {
        id: "arabic-heading",
        type: "element",
        parentId: "frame-root",
        props: {
          tag: "h1",
          text: "مرحبا بكم في المنصة",
          style: { "font-size": "28px", "letter-spacing": "2px", color: "#0f172a" },
        },
        children: [],
      },
      {
        id: "mixed-copy",
        type: "element",
        parentId: "frame-root",
        props: {
          tag: "p",
          text: "التكامل مع HTTPS و +966500000000 جاهز",
          style: { "font-size": "16px", color: "#0f172a" },
        },
        children: [],
      },
      {
        id: "clipped-copy",
        type: "element",
        parentId: "frame-root",
        props: {
          tag: "p",
          text: "نص عربي طويل قد يتعرض للقص عند الضبط الثابت",
          style: { "white-space": "nowrap", overflow: "hidden", "text-overflow": "ellipsis", height: "20px", "font-size": "16px" },
        },
        children: [],
      },
    ],
  });
  doc = commit(doc, setDesignBrief(doc, { productName: "RTL App", domain: "ai-workspace", locale: "ar-SA", direction: "rtl" }), 1);

  const html = exportHtml(doc, "frame-root").html;
  assert.match(html, /<html lang="ar" dir="rtl">/u);

  const evaluateDoc = (candidate) => buildCritiqueReport({
    document: candidate,
    rootId: "frame-root",
    tasteFindings: evaluateTaste(candidate, { rootId: "frame-root" }).findings,
  });

  const before = evaluateDoc(doc);
  assert.equal(before.wcagScope.certificationClaim, false);
  const beforeRules = new Set(before.findings.map((f) => f.ruleId));
  assert.ok(beforeRules.has("rtl:physical-css-property"));
  assert.ok(beforeRules.has("rtl:arabic-letter-spacing"));
  assert.ok(beforeRules.has("rtl:mixed-bidi-unisolated"));
  assert.ok(beforeRules.has("rtl:arabic-clipping-risk"));

  const repaired = await improveDesignInMemory(doc, { evaluate: async (cand) => evaluateDoc(cand), maxIterations: 3 });
  assert.equal(repaired.improved, true);
  assert.ok(repaired.operations.length > 0);
  const fixedDoc = commit(doc, repaired.operations, 2);

  const rootStyle = fixedDoc.nodes["frame-root"].props.style;
  assert.equal(rootStyle["padding-left"], undefined);
  assert.equal(rootStyle["padding-inline-start"], "24px");
  assert.equal(rootStyle["margin-right"], undefined);
  assert.equal(rootStyle["margin-inline-end"], "16px");
  assert.equal(rootStyle["text-align"], "start");
  assert.equal(fixedDoc.nodes["arabic-heading"].props.style["letter-spacing"], "0px");
  assert.equal(fixedDoc.nodes["mixed-copy"].props.style["unicode-bidi"], "isolate");

  // locale: "ar-SA" without explicit direction still emits dir="rtl" in exportHtml.
  let implicitRtlDoc = createDocument({
    id: "doc-implicit-rtl",
    name: "Implicit RTL",
    nodes: [
      { id: "ds-main", type: "design-system", props: newDesignSystemProps() },
      { id: "frame-root", type: "frame", props: { tag: "main", style: {} }, children: [] },
    ],
  });
  implicitRtlDoc = commit(implicitRtlDoc, setDesignBrief(implicitRtlDoc, { productName: "Arabic App", domain: "fintech", locale: "ar-SA" }), 1);
  assert.match(exportHtml(implicitRtlDoc, "frame-root").html, /<html lang="ar-SA" dir="rtl">/u);
});

test("all 48 components instantiate cleanly and 10-stage ninerr workflow exports Arabic RTL workspace via API and CLI", async () => withTempDir(async (dir) => {
  assert.equal(NINERR_COMPONENTS.length, 48);
  assert.equal(WORKFLOW_STAGES.length, 10);

  for (const id of ["chat-thread", "prompt-composer", "tool-call-card", "stepper", "slide-over-drawer", "combobox", "rtl-app-shell"]) {
    const built = buildComponentOperations(id, { idPrefix: `test-${id}` });
    assert.ok(built.operations.length >= 1, `${id} creates operations`);
  }
  const comboA = JSON.stringify(buildComponentOperations("combobox", { idPrefix: "cA" }).operations);
  const comboB = JSON.stringify(buildComponentOperations("combobox", { idPrefix: "cB" }).operations);
  assert.ok(comboA.includes("ninerr-combo-cA-input") && comboB.includes("ninerr-combo-cB-input"), "idSuffix isolates ARIA IDs");

  const wf = await runDesignWorkflow({
    productName: "Al-Mizan AI Studio",
    domain: "ai-workspace",
    locale: "ar-SA",
    direction: "rtl",
    format: "vue",
  });
  assert.equal(wf.stageCount, 10);
  assert.equal(wf.rtl, true);
  assert.equal(wf.wcagScope.certificationClaim, false);
  assert.match(wf.artifacts.html, /<html lang="ar-SA" dir="rtl">/u);
  assert.match(wf.artifacts.code, /<template>/u);
  const parsedDtcg = JSON.parse(wf.artifacts.dtcgTokens);
  assert.equal(typeof parsedDtcg, "object");
  assert.ok(Object.keys(parsedDtcg).length > 0);
  const dupFontWarnings = wf.critique.findings.filter(
    (f) => f.ruleId === "system:duplicate-token-value" && /--font-heading|--font-body/u.test(JSON.stringify(f)),
  );
  assert.deepEqual(dupFontWarnings, [], "distinct Arabic font stacks produce zero duplicate font-token warnings");

  // Exercise --vision when local browser is installed (fails zero if absent, must not throw).
  const visionWf = await runDesignWorkflow({
    productName: "Vision Checked Studio",
    domain: "ai-workspace",
    format: "tsx",
    vision: true,
  });
  const visionStage = visionWf.stages.find((s) => s.stage === "vision-verify");
  assert.equal(visionStage.ok, true);
  if (visionStage.detail.executed) {
    assert.equal(visionStage.detail.cdpBlockedRequests, 0);
    assert.ok(Array.isArray(visionStage.detail.captures) && visionStage.detail.captures.length === 2);
  }

  // Pre-existing export leaf collision fails before creating .ninerr / project.json.
  const collideWf = join(dir, "collide-wf");
  const { mkdirSync, writeFileSync } = await import("node:fs");
  mkdirSync(join(collideWf, "exports"), { recursive: true });
  writeFileSync(join(collideWf, "exports", "preview.html"), "existing");
  await assert.rejects(() => runDesignWorkflow({ domain: "fintech", outDir: collideWf }), /already exists/u);
  assert.equal(existsSync(join(collideWf, ".ninerr")), false);

  const outDir = join(dir, "rtl-workflow-app");
  let out = "";
  let err = "";
  const code = await runCliCommand("workflow", [
    outDir,
    "--name", "Al-Mizan Copilot",
    "--domain", "ai-workspace",
    "--locale", "ar-SA",
    "--direction", "rtl",
    "--format", "tsx",
    "--json",
  ], {
    version: "0.1.0",
    stdout: (s) => { out += s; },
    stderr: (s) => { err += s; },
  });
  assert.equal(code, 0, err);
  const parsed = JSON.parse(out);
  assert.equal(parsed.stageCount, 10);
  assert.equal(parsed.rtl, true);
  assert.ok(existsSync(parsed.persisted.htmlPath));
  assert.ok(existsSync(parsed.persisted.codePath));
  assert.ok(existsSync(parsed.persisted.dtcgPath));
  assert.ok(existsSync(parsed.persisted.cssPath));
  assert.match(readFileSync(parsed.persisted.codePath, "utf8"), /React\.JSX\.Element/u);
  const persistedDtcg = JSON.parse(readFileSync(parsed.persisted.dtcgPath, "utf8"));
  assert.equal(persistedDtcg["bg-canvas"].$type, "color");

  // Extra positional args fail closed.
  assert.equal(await runCliCommand("workflow", [outDir, "extra-arg"], { version: "0.1.0", stdout: () => {}, stderr: () => {} }), 2);

  const opened = openProject(outDir, { owner: "w2-verifier", at: "2026-12-02T00:00:00.000Z" });
  opened.close();
}));
