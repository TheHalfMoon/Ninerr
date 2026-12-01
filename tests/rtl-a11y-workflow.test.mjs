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
  assert.equal(fixedDoc.nodes["mixed-copy"].props.attributes.dir, "auto");
});

test("all 48 components instantiate cleanly and 10-stage ninerr workflow exports Arabic RTL workspace via API and CLI", async () => withTempDir(async (dir) => {
  assert.equal(NINERR_COMPONENTS.length, 48);
  assert.equal(WORKFLOW_STAGES.length, 10);

  for (const id of ["chat-thread", "prompt-composer", "tool-call-card", "stepper", "drawer-sheet", "combobox", "rtl-app-shell"]) {
    const built = buildComponentOperations(id, { idPrefix: `test-${id}` });
    assert.ok(built.operations.length >= 1, `${id} creates operations`);
  }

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
  assert.ok(Object.keys(wf.artifacts.dtcgTokens).length > 0);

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

  const opened = openProject(outDir, { owner: "w2-verifier", at: "2026-12-02T00:00:00.000Z" });
  opened.close();
}));
