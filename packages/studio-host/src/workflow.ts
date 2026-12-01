// Ninerr 10-Stage End-to-End Autonomous Product Design Workflow (Wave 2, PR #491):
// Executes offline context -> brief -> 3 aesthetic directions -> tokens -> native WCAG-AA
// components -> taste & RTL/bidi check -> unified critic (with explicit wcagScope) ->
// bounded non-regressing auto-improvement -> optional real-browser Vision -> multi-format +
// DTCG/CSS token exports.

import { randomUUID } from "node:crypto";
import { lstatSync } from "node:fs";
import { basename, join } from "node:path";
import { buildComponentOperations } from "@ninerr/component-sources";
import { ARCHETYPE_IDS, DOMAIN_ARCHETYPES, evaluateTaste, isRtlBrief, planDesignDirections } from "@ninerr/design-intelligence";
import { compileTokens, createDocument, newDesignSystemProps, setToken } from "@ninerr/document-model";
import { applyTransaction } from "@ninerr/history";
import { createProject, LEGACY_PROJECT_DIRECTORY } from "@ninerr/persistence";
import { buildCritiqueReport, discoverBrowser, improveDesignInMemory, renderAndInspect } from "@ninerr/vision";
import { exportAstro, exportHtml, exportJsx, exportSvelte, exportTailwind, exportVue } from "./code.ts";
import { auditDesignSystem, compileBreakpointsStylesheet } from "./design-system-ops.ts";
import { StudioError } from "./errors.ts";
import { assertNoSymlinkPath } from "./redesign.ts";
import { ensureRealDirectory } from "./research.ts";
import { exportDtcgTokens } from "./tokens-dtcg.ts";
import { writeTrustedFile } from "./trusted-file.ts";

export const WORKFLOW_STAGES = Object.freeze([
  "context",
  "brief",
  "directions",
  "tokens",
  "layout-and-components",
  "taste-and-rtl-check",
  "critique",
  "auto-improve",
  "vision-verify",
  "export",
] as const);

export interface WorkflowOptions {
  productName?: string;
  domain?: string;
  audience?: string;
  density?: "compact" | "balanced" | "spacious";
  themePreference?: "light" | "dark" | "system";
  locale?: string;
  direction?: "ltr" | "rtl" | "auto";
  directionIndex?: number;
  format?: "html" | "jsx" | "tsx" | "tailwind" | "vue" | "svelte" | "astro";
  vision?: boolean;
  outDir?: string;
}

const VALID_FORMATS = ["html", "jsx", "tsx", "tailwind", "vue", "svelte", "astro"] as const;
const EXT_BY_FORMAT: Record<string, string> = {
  html: "html",
  jsx: "jsx",
  tsx: "tsx",
  tailwind: "tsx",
  vue: "vue",
  svelte: "svelte",
  astro: "astro",
};

function selectComponentsForBrief(domain: string, rtl: boolean): string[] {
  if (rtl) {
    return domain === "ai-workspace"
      ? ["rtl-app-shell", "chat-thread", "prompt-composer"]
      : ["rtl-app-shell", "kpi-card", "feature-grid"];
  }
  if (domain === "ai-workspace") return ["navbar", "chat-thread", "tool-call-card", "prompt-composer"];
  if (domain === "developer-tools") return ["navbar", "command-bar", "tabs", "data-table"];
  if (domain === "healthcare" || domain === "fintech" || domain === "admin-data") {
    return ["navbar", "kpi-card", "data-table", "toast-alert"];
  }
  return ["navbar", "hero-section", "feature-grid", "cta-banner"];
}

function renderFrameworkOutput(doc: any, targetId: string, format: string) {
  if (format === "html") {
    const out = exportHtml(doc, targetId);
    return { text: out.html, componentName: out.componentName, layers: out.layers };
  }
  if (format === "jsx" || format === "tsx") {
    const res = exportJsx(doc, targetId, {});
    return {
      text: format === "tsx"
        ? `import type React from "react";\n\n${res.code.replace(/^(export function [A-Za-z0-9_]+\(\)) \{/mu, "$1: React.JSX.Element {")}`
        : res.code,
      componentName: res.componentName,
      layers: res.layers,
    };
  }
  const res =
    format === "tailwind" ? exportTailwind(doc, targetId)
      : format === "vue" ? exportVue(doc, targetId)
        : format === "svelte" ? exportSvelte(doc, targetId)
          : exportAstro(doc, targetId);
  const css = res.css?.trim() ?? "";
  const emitted = res.code.trimEnd();
  return {
    text: css === "" ? emitted : `${emitted}\n\n/* Its stylesheet:\n${css.replace(/\*\//gu, "* /")}\n*/\n`,
    componentName: res.componentName,
    layers: res.layers,
  };
}

/**
 * Execute Ninerr's deterministic 10-stage autonomous product design pipeline.
 */
export async function runDesignWorkflow(options: WorkflowOptions = {}) {
  const startedAt = performance.now();
  const domain = options.domain ?? "enterprise-saas";
  if (!ARCHETYPE_IDS.includes(domain as any)) {
    throw new StudioError(400, "invalid-domain", `unknown domain ${JSON.stringify(domain)} (choose ${ARCHETYPE_IDS.join(", ")})`);
  }
  const themePreference = options.themePreference ?? "system";
  if (!["light", "dark", "system"].includes(themePreference)) {
    throw new StudioError(400, "invalid-theme", "--theme must be light, dark, or system");
  }
  const format = options.format ?? "tsx";
  if (!VALID_FORMATS.includes(format as any)) {
    throw new StudioError(400, "invalid-format", `unsupported format ${JSON.stringify(format)} (use ${VALID_FORMATS.join(", ")})`);
  }

  const archetype = DOMAIN_ARCHETYPES[domain as keyof typeof DOMAIN_ARCHETYPES];
  if (options.productName !== undefined && /[\u0000-\u001f\u007f-\u009f\u202A-\u202E\u2066-\u2069]/u.test(options.productName)) {
    throw new StudioError(400, "invalid-product-name", "productName must not contain control or bidirectional override characters");
  }
  const productName = (options.productName?.trim() || `${archetype.title.split("&")[0].trim()} Workspace`).slice(0, 160);
  const density = options.density ?? archetype.defaultDensity;
  const locale = options.locale;
  const direction = options.direction;
  const stages: Array<{ stage: string; ok: boolean; detail: Record<string, unknown> }> = [];

  // Stage 1: Context
  stages.push({
    stage: "context",
    ok: true,
    detail: { productName, domain, density, themePreference, ...(locale ? { locale } : {}), ...(direction ? { direction } : {}), format },
  });

  // Stage 2 & 3: Structured brief & 3-direction planner
  const planned = planDesignDirections({
    productName,
    domain,
    ...(options.audience ? { audience: options.audience } : {}),
    density,
    themePreference,
    ...(locale ? { locale } : {}),
    ...(direction ? { direction } : {}),
  });
  const rtl = isRtlBrief(planned.brief);
  const idx = Number.isInteger(options.directionIndex) ? Math.max(0, Math.min(planned.directions.length - 1, Number(options.directionIndex))) : 0;
  const chosenDir = planned.directions[idx];

  stages.push({ stage: "brief", ok: true, detail: { brief: planned.brief, rtl } });
  stages.push({
    stage: "directions",
    ok: true,
    detail: { count: planned.directions.length, selectedDirectionId: chosenDir.id, selectedDirectionName: chosenDir.name },
  });

  // Stage 4: Design-system node, dual-mode tokens, breakpoints
  const dsProps = newDesignSystemProps();
  dsProps.collections = [{
    id: "theme",
    name: "Theme",
    modes: [{ id: "light", name: "Light" }, { id: "dark", name: "Dark" }],
    defaultMode: themePreference === "dark" ? "dark" : "light",
  }];
  dsProps.brief = {
    domain,
    productName,
    density,
    themePreference,
    aestheticDirection: chosenDir.name,
    ...(planned.brief.locale ? { locale: planned.brief.locale } : {}),
    ...(planned.brief.direction ? { direction: planned.brief.direction } : {}),
  };
  dsProps.breakpoints = [
    { id: "mobile", name: "Mobile", maxWidth: 640 },
    { id: "desktop", name: "Desktop", minWidth: 1024 },
  ];
  const bpCss = compileBreakpointsStylesheet(dsProps.breakpoints, {
    mobile: "[data-ninerr-page] { padding: 16px; gap: 16px; }",
    desktop: "[data-ninerr-page] { padding: 32px; gap: 24px; }",
  });

  const documentId = `doc-${randomUUID().slice(0, 12)}`;
  let doc = createDocument({
    id: documentId,
    name: productName,
    nodes: [
      { id: "ds-main", type: "design-system", props: dsProps },
      {
        id: "frame-root",
        type: "frame",
        props: {
          name: productName,
          tag: "main",
          attributes: {
            ...(planned.brief.locale ? { lang: planned.brief.locale } : {}),
            ...(rtl ? { dir: "rtl" } : planned.brief.direction ? { dir: planned.brief.direction } : {}),
          },
          style: {
            width: "100%",
            "max-width": "1200px",
            margin: "0 auto",
            "padding-inline": "24px",
            "padding-block": "24px",
            display: "flex",
            "flex-direction": "column",
            gap: "24px",
            "background-color": "var(--bg-canvas)",
            color: "var(--text-primary)",
            "font-family": "var(--font-body)",
            ...(rtl ? { "letter-spacing": "0px", "text-align": "start" } : {}),
          },
          stylesheet: bpCss,
        },
        children: [],
      },
    ],
  });

  let txSeq = 0;
  const applyOps = (ops: any[], intent: string) => {
    if (!Array.isArray(ops) || ops.length === 0) return;
    txSeq += 1;
    doc = applyTransaction(doc, {
      id: `wf-tx-${txSeq}`,
      actor: "ninerr-workflow",
      intent,
      operations: ops,
    }).document;
  };
  for (const tok of chosenDir.tokens) {
    applyOps(
      setToken(doc, {
        name: tok.name,
        type: tok.type,
        collection: "theme",
        values: { light: tok.light, dark: tok.dark ?? tok.light },
        ...(tok.description ? { description: tok.description } : {}),
      }),
      `Seed token ${tok.name}`,
    );
  }
  stages.push({ stage: "tokens", ok: true, detail: { tokenCount: chosenDir.tokens.length, modes: ["light", "dark"] } });

  // Stage 5: Layout & accessible components
  const selectedComponents = selectComponentsForBrief(domain, rtl);
  for (let i = 0; i < selectedComponents.length; i += 1) {
    const compId = selectedComponents[i];
    const built = buildComponentOperations(compId, {
      parentId: "frame-root",
      insertIndex: doc.nodes["frame-root"].children.length,
      idPrefix: `wf${i}`,
    });
    applyOps(built.operations, `Add component ${compId}`);
  }
  stages.push({
    stage: "layout-and-components",
    ok: true,
    detail: { componentIds: selectedComponents, nodeCount: Object.keys(doc.nodes).length },
  });

  // Stage 6: Taste + RTL/bidi + Design System audit
  const taste = evaluateTaste(doc, { rootId: "frame-root" });
  const sysAudit = auditDesignSystem(doc);
  stages.push({
    stage: "taste-and-rtl-check",
    ok: sysAudit.summary.errors === 0,
    detail: { tasteSummary: taste.summary, systemErrors: sysAudit.summary.errors, systemWarnings: sysAudit.summary.warnings },
  });

  // Stage 7: Unified Critique (with explicit wcagScope)
  const evaluateDoc = (candidate: any) => {
    const t = evaluateTaste(candidate, { rootId: "frame-root" });
    const s = auditDesignSystem(candidate);
    return buildCritiqueReport({
      document: candidate,
      rootId: "frame-root",
      tasteFindings: t.findings,
      systemFindings: s.findings,
    });
  };
  const critiqueBefore = evaluateDoc(doc);
  stages.push({
    stage: "critique",
    ok: critiqueBefore.summary.errors === 0,
    detail: { summary: critiqueBefore.summary, wcagScope: critiqueBefore.wcagScope },
  });

  // Stage 8: Bounded non-regressing auto-improve
  const improved = await improveDesignInMemory(doc, {
    evaluate: async (cand) => evaluateDoc(cand),
    maxIterations: 3,
  });
  if (improved.improved && improved.operations.length > 0) {
    applyOps(improved.operations, "Auto-improve deterministic defects");
  }
  const critiqueAfter = evaluateDoc(doc);
  stages.push({
    stage: "auto-improve",
    ok: critiqueAfter.summary.errors === 0,
    detail: {
      improved: improved.improved,
      iterationsRun: improved.iterationsRun,
      beforeScore: improved.baseline.defectScore,
      afterScore: critiqueAfter.summary.defectScore,
    },
  });

  // Stage 9: Optional local browser Vision check
  const htmlOut = exportHtml(doc, "frame-root");
  let visionSummary: Record<string, unknown> = { executed: false, reason: "vision-not-requested" };
  if (options.vision === true) {
    const browserPath = await discoverBrowser();
    if (!browserPath) {
      visionSummary = { executed: false, reason: "browser-not-installed" };
    } else {
      const inspected = await renderAndInspect(htmlOut.html, { viewports: ["desktop", "mobile"] });
      visionSummary = {
        executed: true,
        browserPath: basename(browserPath),
        networkAttempts: inspected.networkAttempts,
        captures: inspected.captures.map((c: any) => ({
          viewport: c.viewport,
          overflowPx: c.metrics?.horizontalOverflowPx ?? 0,
          contrastFailures: c.metrics?.lowContrastCount ?? 0,
        })),
      };
    }
  }
  stages.push({ stage: "vision-verify", ok: true, detail: visionSummary });

  // Stage 10: Multi-format code, DTCG JSON, CSS tokens, optional disk write
  const codeOut = format === "html"
    ? { text: htmlOut.html, componentName: htmlOut.componentName, layers: htmlOut.layers }
    : renderFrameworkOutput(doc, "frame-root", format);
  const dtcgTokens = exportDtcgTokens(doc);
  const compiledTokensCss = compileTokens(doc);

  let persisted: Record<string, string> | null = null;
  if (options.outDir !== undefined) {
    const preOut = assertNoSymlinkPath(options.outDir, "workflow output directory");
    for (const checkName of ["project.json", ".ninerr", LEGACY_PROJECT_DIRECTORY]) {
      let existing: any = null;
      try {
        existing = lstatSync(join(preOut, checkName));
      } catch (e) {
        const code = (e as NodeJS.ErrnoException)?.code;
        if (code !== "ENOENT" && code !== "ENOTDIR") throw e;
      }
      if (existing !== null) {
        throw new StudioError(409, "project-exists", `${preOut} already contains ${checkName}`);
      }
    }
    const safeOut = ensureRealDirectory(preOut, "workflow output directory");
    const projectId = `proj-${randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    createProject(safeOut, { projectId, document: doc, createdAt: now });
    const exportsDir = ensureRealDirectory(join(safeOut, "exports"), "workflow exports directory");
    const checkLeaf = (leafName: string, label: string) => {
      const target = assertNoSymlinkPath(join(exportsDir, leafName), label);
      let stat: any = null;
      try {
        stat = lstatSync(target);
      } catch (e) {
        if ((e as NodeJS.ErrnoException)?.code !== "ENOENT") throw e;
      }
      if (stat !== null) {
        throw new StudioError(409, "export-exists", `${target} already exists`);
      }
      return target;
    };
    const htmlPath = checkLeaf("preview.html", "workflow html export");
    const codeFile = format === "html"
      ? htmlPath
      : checkLeaf(`WorkflowView.${EXT_BY_FORMAT[format]}`, "workflow code export");
    const dtcgPath = checkLeaf("tokens.dtcg.json", "workflow dtcg export");
    const cssPath = checkLeaf("tokens.css", "workflow css export");
    writeTrustedFile(htmlPath, htmlOut.html);
    if (format !== "html") writeTrustedFile(codeFile, codeOut.text);
    writeTrustedFile(dtcgPath, `${JSON.stringify(dtcgTokens, null, 2)}\n`);
    writeTrustedFile(cssPath, compiledTokensCss);
    persisted = { projectDir: safeOut, htmlPath, codePath: codeFile, dtcgPath, cssPath };
  }

  stages.push({
    stage: "export",
    ok: true,
    detail: { format, componentName: codeOut.componentName, htmlBytes: Buffer.byteLength(htmlOut.html, "utf8"), codeBytes: Buffer.byteLength(codeOut.text, "utf8"), persisted },
  });

  return {
    stages,
    stageCount: stages.length,
    documentId,
    productName,
    domain,
    rtl,
    direction: chosenDir.name,
    format,
    durationMs: Math.round((performance.now() - startedAt) * 10) / 10,
    critique: critiqueAfter,
    wcagScope: critiqueAfter.wcagScope,
    persisted,
    artifacts: {
      html: htmlOut.html,
      code: codeOut.text,
      dtcgTokens,
      tokensCss: compiledTokensCss,
    },
  };
}
