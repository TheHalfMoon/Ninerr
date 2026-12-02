// Ninerr 10-Stage End-to-End Autonomous Product Design Workflow + shared seeding/export/path helpers:
// Executes offline context -> brief -> 3 aesthetic directions -> tokens -> native WCAG-AA
// components -> taste & RTL/bidi check -> unified critic (with explicit wcagScope) ->
// bounded non-regressing auto-improvement -> optional real-browser Vision -> multi-format +
// DTCG/CSS token exports.

import { randomUUID } from "node:crypto";
import { lstatSync } from "node:fs";
import { basename, join, parse as parsePath, resolve } from "node:path";
import { buildComponentOperations } from "@ninerr/component-sources";
import { ARCHETYPE_IDS, DOMAIN_ARCHETYPES, evaluateTaste, isRtlBrief, planDesignDirections } from "@ninerr/design-intelligence";
import { compileTokens, createDocument, newDesignSystemProps, setToken } from "@ninerr/document-model";
import { applyTransaction } from "@ninerr/history";
import { LEGACY_PROJECT_DIRECTORY, createProject } from "@ninerr/persistence";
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
  replace?: boolean;
}

export const WORKFLOW_EXPORT_FORMATS = ["html", "jsx", "tsx", "tailwind", "vue", "svelte", "astro"] as const;
export const EXT_BY_FORMAT: Record<string, string> = Object.freeze({
  html: "html",
  jsx: "jsx",
  tsx: "tsx",
  tailwind: "tsx",
  vue: "vue",
  svelte: "svelte",
  astro: "astro",
});

const PROJECT_TITLE_MAX_LEN = 160;
const JOINERS = /[\u200c\u200d\u061c]/gu;
const HIDDEN_TEXT = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\u{34f}\u{115f}\u{1160}\u{2800}\u{3164}\u{ffa0}]/u;
const SELECTOR_SMUGGLING = /(?<![\p{Extended_Pictographic}0-9#*])[\u{fe0e}\u{fe0f}]|[\u{fe00}-\u{fe0d}]|(?<!\p{Ideographic})[\u{e0100}-\u{e01ef}]/u;

export function lstatOrNull(targetPath: string) {
  try {
    return lstatSync(targetPath);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT" || code === "ENOTDIR") return null;
    throw error;
  }
}

export function validateSafePathSegments(
  rawOpt: string,
  flagLabel: string,
  kind: "file" | "dir",
): string {
  if (/[\u0000-\u001f\u007f-\u009f]/u.test(rawOpt)) {
    throw new Error(`${flagLabel} ${JSON.stringify(rawOpt)} contains control characters`);
  }
  const resolved = assertNoSymlinkPath(resolve(rawOpt), `${flagLabel} path`);
  const parsed = parsePath(resolved);
  const tail = resolved.slice(parsed.root.length);
  const segments = tail.split(/[/\\]+/u).filter(Boolean);
  if (segments.length === 0) {
    throw new Error(
      kind === "file"
        ? `${flagLabel} ${JSON.stringify(rawOpt)} must name a file`
        : `${flagLabel}: choose a project subfolder, not the filesystem root`,
    );
  }
  for (const seg of segments) {
    if (/[<>:"|?*]/u.test(seg)) {
      throw new Error(`${flagLabel} ${JSON.stringify(rawOpt)} contains forbidden path characters`);
    }
    if (/[ .]$/u.test(seg)) {
      throw new Error(`${flagLabel} ${JSON.stringify(rawOpt)} must not have segments ending in a dot or space`);
    }
    if (/^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:[\s.]|$)/iu.test(seg)) {
      throw new Error(`${flagLabel} ${JSON.stringify(rawOpt)} uses a reserved device name`);
    }
  }
  return resolved;
}

export function assertSafeUserText(field: string, value: string): void {
  const visible = value.replace(JOINERS, "");
  if (!value.isWellFormed() || HIDDEN_TEXT.test(visible) || SELECTOR_SMUGGLING.test(value)) {
    throw new StudioError(400, "invalid-text", `${field} must not contain control, hidden, or bidirectional override characters`);
  }
}

export function sanitizeProjectTitle(explicitName: string | undefined, derivedFallback: string): string {
  if (explicitName !== undefined) {
    assertSafeUserText("--name", explicitName);
    const trimmed = explicitName.trim();
    if (trimmed.length === 0 || trimmed.length > PROJECT_TITLE_MAX_LEN) {
      throw new Error(`--name must be 1..${PROJECT_TITLE_MAX_LEN} characters`);
    }
    return trimmed;
  }
  const cleaned = derivedFallback
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\u200B-\u200D]/gu, " ")
    .trim()
    .slice(0, PROJECT_TITLE_MAX_LEN)
    .trim();
  return cleaned.length > 0 ? cleaned : "Ninerr Project";
}

export function checkLeafFileWritable(
  filePath: string,
  rawOpt: string,
  replace: boolean,
  commandLabel: string,
  flagLabel = "--out",
): string | null {
  const existing = lstatOrNull(filePath);
  if (existing !== null) {
    if (existing.isSymbolicLink() || !existing.isFile()) {
      throw new Error(`${flagLabel} ${JSON.stringify(rawOpt)} must be a regular non-symlink file`);
    }
    if (!replace) {
      return `${commandLabel}: ${filePath} already exists (pass --replace to overwrite)\n`;
    }
  }
  return null;
}

export function buildDomainSeededDocument({
  title,
  domain,
  themePreference = "system",
  density,
  audience,
  locale,
  direction,
  directionIndex,
  documentId = `doc-${randomUUID().slice(0, 12)}`,
}: {
  title: string;
  domain: string;
  themePreference?: "light" | "dark" | "system";
  density?: "compact" | "balanced" | "spacious";
  audience?: string;
  locale?: string;
  direction?: "ltr" | "rtl" | "auto";
  directionIndex?: number;
  documentId?: string;
}) {
  if (!ARCHETYPE_IDS.includes(domain as any)) {
    throw new Error(`unknown domain ${JSON.stringify(domain)} (choose ${ARCHETYPE_IDS.join(", ")})`);
  }
  const archetype = DOMAIN_ARCHETYPES[domain as keyof typeof DOMAIN_ARCHETYPES];
  const resolvedDensity = density ?? archetype?.defaultDensity ?? "balanced";
  const planned = planDesignDirections({
    domain,
    productName: title,
    ...(audience ? { audience } : {}),
    density: resolvedDensity,
    themePreference,
    ...(locale ? { locale } : {}),
    ...(direction ? { direction } : {}),
  });
  const recommendedIdx = planned.directions.findIndex((d) => d.id === planned.recommendedDirectionId);
  const dirIdx = typeof directionIndex === "number" && Number.isInteger(directionIndex)
    ? Math.max(0, Math.min(planned.directions.length - 1, directionIndex))
    : (recommendedIdx >= 0 ? recommendedIdx : 0);
  const dir = planned.directions[dirIdx];
  const rtl = isRtlBrief(planned.brief);

  const dsProps = newDesignSystemProps();
  dsProps.collections = [{
    id: "theme",
    name: "Theme",
    modes: [{ id: "light", name: "Light" }, { id: "dark", name: "Dark" }],
    defaultMode: themePreference === "dark" ? "dark" : "light",
  }];
  dsProps.brief = {
    domain,
    productName: title,
    ...(audience ? { audience } : {}),
    density: resolvedDensity,
    themePreference,
    aestheticDirection: dir.name,
    ...(planned.brief.locale ? { locale: planned.brief.locale } : {}),
    ...(planned.brief.direction ? { direction: planned.brief.direction } : {}),
  };
  dsProps.breakpoints = [
    { id: "mobile", name: "Mobile", maxWidth: 640 },
    { id: "desktop", name: "Desktop", minWidth: 1024 },
  ];
  const bpCss = compileBreakpointsStylesheet(
    dsProps.breakpoints,
    {
      mobile: "[data-ninerr-page] { padding: 16px; gap: 16px; }",
      desktop: "[data-ninerr-page] { padding: 32px; gap: 24px; }",
    },
  );
  let doc = createDocument({
    id: documentId,
    name: title,
    nodes: [
      { id: "ds-main", type: "design-system", props: dsProps },
      {
        id: "frame-root",
        type: "frame",
        props: {
          name: title,
          tag: "main",
          ...(planned.brief.locale || planned.brief.direction ? {
            attributes: {
              ...(planned.brief.locale ? { lang: planned.brief.locale } : {}),
              ...(rtl ? { dir: "rtl" } : planned.brief.direction ? { dir: planned.brief.direction } : {}),
            },
          } : {}),
          style: {
            width: "100%",
            "max-width": "1200px",
            margin: "0 auto",
            padding: "24px",
            display: "flex",
            "flex-direction": "column",
            gap: "24px",
            background: "var(--bg-canvas)",
            color: "var(--text-primary)",
            "font-family": "var(--font-body)",
            ...(rtl ? { "letter-spacing": "0px", "text-align": "start" } : {}),
          },
          stylesheet: `body { background: var(--bg-canvas); color: var(--text-primary); }\n${bpCss}`,
        },
        children: [],
      },
    ],
  });
  let txSeq = 0;
  for (const tok of dir.tokens) {
    const ops = setToken(doc, {
      name: tok.name,
      type: tok.type,
      collection: "theme",
      values: { light: tok.light, dark: tok.dark ?? tok.light },
      ...(tok.description ? { description: tok.description } : {}),
    });
    if (Array.isArray(ops) && ops.length > 0) {
      txSeq += 1;
      doc = applyTransaction(doc, {
        id: `cli-init-tx-${txSeq}`,
        actor: "ninerr-cli",
        operations: ops,
      }).document;
    }
  }
  return { doc, brief: planned.brief, planned, selectedDirection: dir, direction: dir.name, tokenCount: dir.tokens.length, rtl };
}

export function formatDocumentExport(doc: any, targetId: string, format: string): { text: string; componentName: string; layers: number } {
  if (format === "html") {
    const res = exportHtml(doc, targetId);
    return { text: res.html, componentName: res.componentName, layers: res.layers };
  }
  if (format === "vue" || format === "svelte" || format === "astro") {
    const res = format === "vue" ? exportVue(doc, targetId) : format === "svelte" ? exportSvelte(doc, targetId) : exportAstro(doc, targetId);
    return { text: res.code, componentName: res.componentName, layers: res.layers };
  }
  const res = format === "tailwind" ? exportTailwind(doc, targetId) : exportJsx(doc, targetId);
  const emitted = format === "tsx"
    ? `import type React from "react";\n\n${res.code.replace(/^(export function [A-Za-z0-9_]+\(\)) \{/mu, "$1: React.JSX.Element {")}`
    : res.code;
  const css = [res.tokens, res.stylesheet].filter((p): p is string => typeof p === "string" && p !== "").join("\n");
  return {
    text: css === "" ? emitted : `${emitted}\n\n/* Its stylesheet:\n${css.replace(/\*\//gu, "* /")}\n*/\n`,
    componentName: res.componentName,
    layers: res.layers,
  };
}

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

function workflowComponentOptions(
  compId: string,
  { productName, domain, rtl }: { productName: string; domain: string; rtl: boolean },
): Record<string, unknown> {
  if (compId === "navbar") {
    return {
      brand: productName,
      ctaLabel: domain === "healthcare" ? "Open queue" : domain === "fintech" ? "New transfer" : "Get started",
    };
  }
  if (compId === "hero-section") {
    return { headline: productName };
  }
  if (compId === "rtl-app-shell") {
    return { title: productName };
  }
  if (compId === "chat-thread" || compId === "prompt-composer") {
    return { rtl };
  }
  if (compId === "kpi-card") {
    if (domain === "healthcare") {
      return { label: "Median Door-to-Triage", value: "11 min", delta: "-3 min vs 7d average" };
    }
    if (domain === "fintech") {
      return { label: "Daily Settled Volume", value: "$4.2M", delta: "+9.4% vs 7d average" };
    }
    if (domain === "admin-data") {
      return { label: "Median Checkout Conversion", value: "4.82%", delta: "+0.6% vs last 14d" };
    }
  }
  if (compId === "data-table") {
    if (domain === "healthcare") {
      return {
        columns: ["Patient Queue", "Triage Level", "Wait Time"],
        rows: [
          ["Bay 04 - Cardiac Check", "Urgent", "06 min"],
          ["Bay 11 - Follow-up", "Stable", "14 min"],
        ],
      };
    }
    if (domain === "fintech") {
      return {
        columns: ["Ledger Rail", "Status", "Settlement"],
        rows: [
          ["Treasury Batch #412", "Active", "1.4 s"],
          ["SEPA Instant Clear", "Active", "0.8 s"],
        ],
      };
    }
    if (domain === "developer-tools") {
      return {
        columns: ["Service Target", "Status", "P95 Latency"],
        rows: [
          ["Trace Collector", "Healthy", "14 ms"],
          ["Symbolicator Worker", "Healthy", "22 ms"],
        ],
      };
    }
  }
  if (compId === "toast-alert") {
    return {
      title: `${productName} Ready`,
      message: "Workspace tokens, typography, and layout checks synced cleanly.",
    };
  }
  return {};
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
  if (!WORKFLOW_EXPORT_FORMATS.includes(format as any)) {
    throw new StudioError(400, "invalid-format", `unsupported format ${JSON.stringify(format)} (use ${WORKFLOW_EXPORT_FORMATS.join(", ")})`);
  }
  if (options.productName !== undefined) {
    assertSafeUserText("productName", options.productName);
    if (options.productName.trim().length === 0 || options.productName.trim().length > PROJECT_TITLE_MAX_LEN) {
      throw new StudioError(400, "invalid-product-name", `productName must be 1..${PROJECT_TITLE_MAX_LEN} characters`);
    }
  }
  if (options.audience !== undefined) {
    assertSafeUserText("audience", options.audience);
  }
  const replace = options.replace === true;

  // Pre-validate `outDir` path segments, symlinks, existing project, and export leaf conflicts BEFORE any computation or mkdir.
  let validatedOutDir: string | undefined;
  const codeLeafName = format === "html" ? null : `WorkflowView.${EXT_BY_FORMAT[format]}`;
  if (options.outDir !== undefined) {
    validatedOutDir = validateSafePathSegments(options.outDir, "workflow output directory", "dir");
    const rootStat = lstatOrNull(validatedOutDir);
    if (rootStat !== null) {
      if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
        throw new StudioError(409, "invalid-outdir", "workflow output directory must be a regular non-symlink directory");
      }
      for (const marker of ["project.json", ".ninerr", LEGACY_PROJECT_DIRECTORY]) {
        if (lstatOrNull(join(validatedOutDir, marker)) !== null) {
          throw new StudioError(409, "project-exists", `${validatedOutDir} already contains ${marker} (choose a fresh folder)`);
        }
      }
      const existingExports = lstatOrNull(join(validatedOutDir, "exports"));
      if (existingExports !== null) {
        if (existingExports.isSymbolicLink() || !existingExports.isDirectory()) {
          throw new StudioError(409, "invalid-outdir", "workflow exports directory must be a regular non-symlink directory");
        }
        const leaves = ["preview.html", ...(codeLeafName ? [codeLeafName] : []), "tokens.dtcg.json", "tokens.css"];
        for (const leaf of leaves) {
          const conflict = checkLeafFileWritable(join(validatedOutDir, "exports", leaf), leaf, replace, "ninerr workflow", "export");
          if (conflict !== null) {
            throw new StudioError(409, "export-exists", conflict.trim());
          }
        }
      }
    }
  }

  const archetype = DOMAIN_ARCHETYPES[domain as keyof typeof DOMAIN_ARCHETYPES];
  const productName = options.productName !== undefined
    ? options.productName.trim()
    : `${archetype.title.split("&")[0].trim()} Workspace`.slice(0, PROJECT_TITLE_MAX_LEN);
  const density = options.density ?? archetype.defaultDensity;
  const documentId = `doc-${randomUUID().slice(0, 12)}`;

  const stages: Array<{ stage: string; ok: boolean; detail: Record<string, unknown> }> = [];

  // Stage 1: Context
  stages.push({
    stage: "context",
    ok: true,
    detail: { productName, domain, density, themePreference, ...(options.locale ? { locale: options.locale } : {}), ...(options.direction ? { direction: options.direction } : {}), format },
  });

  // Stages 2-4: Brief, 3 aesthetic directions, and design-system tokens/breakpoints
  const seeded = buildDomainSeededDocument({
    title: productName,
    domain,
    themePreference,
    density,
    audience: options.audience,
    locale: options.locale,
    direction: options.direction,
    ...(options.directionIndex !== undefined ? { directionIndex: options.directionIndex } : {}),
    documentId,
  });
  let doc = seeded.doc;

  stages.push({ stage: "brief", ok: true, detail: { brief: seeded.brief, rtl: seeded.rtl } });
  stages.push({
    stage: "directions",
    ok: true,
    detail: { count: seeded.planned.directions.length, selectedDirectionId: seeded.selectedDirection.id, selectedDirectionName: seeded.direction },
  });
  stages.push({ stage: "tokens", ok: true, detail: { tokenCount: seeded.tokenCount, modes: ["light", "dark"] } });

  // Stage 5: Layout & accessible native components (navbar before h1; skip extra h1 if hero-section supplies h1)
  const selectedComponents = selectComponentsForBrief(domain, seeded.rtl);
  const insertComponent = (compId: string, prefix: string, txId: string) => {
    const built = buildComponentOperations(compId, {
      parentId: "frame-root",
      insertIndex: doc.nodes["frame-root"].children.length,
      idPrefix: prefix,
      options: workflowComponentOptions(compId, { productName, domain, rtl: seeded.rtl }),
    });
    doc = applyTransaction(doc, {
      id: txId,
      actor: "ninerr-workflow",
      intent: `Add component ${compId}`,
      operations: built.operations,
    }).document;
  };
  let startIdx = 0;
  if (selectedComponents[0] === "navbar") {
    insertComponent("navbar", "wf0", "wf-cmp-0");
    startIdx = 1;
  }
  if (!selectedComponents.includes("hero-section")) {
    doc = applyTransaction(doc, {
      id: "wf-page-heading",
      actor: "ninerr-workflow",
      intent: "Add primary page heading",
      operations: [
        {
          type: "insert-node",
          parentId: "frame-root",
          index: doc.nodes["frame-root"].children.length,
          node: {
            id: "wf-page-h1",
            type: "element",
            props: {
              tag: "h1",
              name: "Page Heading",
              style: {
                "font-size": "32px",
                "line-height": "1.2",
                margin: "0",
                color: "var(--text-primary)",
                "font-family": "var(--font-heading)",
                ...(seeded.rtl ? { "letter-spacing": "0px", "text-align": "start" } : {}),
              },
            },
          },
        },
        {
          type: "insert-node",
          parentId: "wf-page-h1",
          index: 0,
          node: { id: "wf-page-h1-t", type: "text", props: { text: productName } },
        },
      ],
    }).document;
  }
  for (let i = startIdx; i < selectedComponents.length; i += 1) {
    insertComponent(selectedComponents[i], `wf${i}`, `wf-cmp-${i}`);
  }
  stages.push({
    stage: "layout-and-components",
    ok: true,
    detail: { componentIds: selectedComponents, nodeCount: Object.keys(doc.nodes).length },
  });

  // Stage 6: Taste + RTL/bidi + Design System audit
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
  const taste = evaluateTaste(doc, { rootId: "frame-root" });
  const sysAudit = auditDesignSystem(doc);
  stages.push({
    stage: "taste-and-rtl-check",
    ok: sysAudit.summary.errors === 0,
    detail: { tasteSummary: taste.summary, systemErrors: sysAudit.summary.errors, systemWarnings: sysAudit.summary.warnings },
  });

  // Stage 7: Unified Critique (with explicit wcagScope)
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
    doc = applyTransaction(doc, {
      id: "wf-auto-improve",
      actor: "ninerr-workflow",
      intent: "Auto-improve deterministic defects",
      operations: improved.operations,
    }).document;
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

  // Stage 9: Optional local browser Vision check (exact options object contract + telemetry fields)
  let visionSummary: Record<string, unknown> = { executed: false, reason: "vision-not-requested" };
  if (options.vision === true) {
    let browserPath: string | null = null;
    try {
      browserPath = discoverBrowser();
    } catch {
      browserPath = null;
    }
    if (!browserPath) {
      visionSummary = { executed: false, reason: "browser-not-installed" };
    } else {
      const visionHtml = exportHtml(doc, "frame-root", { includeNodeIds: true }).html;
      const inspected = await renderAndInspect({
        html: visionHtml,
        viewports: ["desktop", "mobile"],
        colorScheme: themePreference === "dark" ? "dark" : "light",
        captureScreenshot: false,
        browserPath,
      });
      visionSummary = {
        executed: true,
        browserPath: basename(browserPath),
        cdpBlockedRequests: inspected.egress.cdpBlocked.length,
        proxyBlockedRequests: inspected.egress.proxyBlocked.length,
        captures: inspected.captures.map((c: any) => ({
          viewport: c.viewport.id,
          overflowPx: c.telemetry?.overflowPx ?? 0,
          lowContrastCount: c.telemetry?.lowContrast?.length ?? 0,
        })),
      };
    }
  }
  stages.push({ stage: "vision-verify", ok: true, detail: visionSummary });

  // Stage 10: Multi-format code, valid W3C DTCG JSON, CSS tokens, optional disk persistence
  const htmlOut = exportHtml(doc, "frame-root");
  const codeOut = format === "html"
    ? { text: htmlOut.html, componentName: htmlOut.componentName, layers: htmlOut.layers }
    : formatDocumentExport(doc, "frame-root", format);
  const dtcgTokens = exportDtcgTokens(doc);
  const compiledTokensCss = compileTokens(doc);

  let persisted: Record<string, string> | null = null;
  if (validatedOutDir !== undefined) {
    const safeOut = ensureRealDirectory(validatedOutDir, "workflow output directory");
    const exportsDir = ensureRealDirectory(join(safeOut, "exports"), "workflow exports directory");
    const prepareLeaf = (leafName: string, label: string) => {
      const target = assertNoSymlinkPath(join(exportsDir, leafName), label);
      const conflict = checkLeafFileWritable(target, leafName, replace, "ninerr workflow", "export");
      if (conflict !== null) {
        throw new StudioError(409, "export-exists", conflict.trim());
      }
      return target;
    };
    const htmlPath = prepareLeaf("preview.html", "workflow html export");
    const codeFile = codeLeafName === null ? htmlPath : prepareLeaf(codeLeafName, "workflow code export");
    const dtcgPath = prepareLeaf("tokens.dtcg.json", "workflow dtcg export");
    const cssPath = prepareLeaf("tokens.css", "workflow css export");

    const projectId = `proj-${randomUUID().slice(0, 12)}`;
    createProject(safeOut, { projectId, document: doc, createdAt: new Date().toISOString() });
    writeTrustedFile(htmlPath, htmlOut.html);
    if (codeLeafName !== null) writeTrustedFile(codeFile, codeOut.text);
    writeTrustedFile(dtcgPath, dtcgTokens);
    writeTrustedFile(cssPath, compiledTokensCss);
    persisted = { projectDir: safeOut, htmlPath, codePath: codeFile, dtcgPath, cssPath };
  }

  stages.push({
    stage: "export",
    ok: true,
    detail: {
      format,
      componentName: codeOut.componentName,
      htmlBytes: Buffer.byteLength(htmlOut.html, "utf8"),
      codeBytes: Buffer.byteLength(codeOut.text, "utf8"),
      persisted,
    },
  });

  return {
    stages,
    stageCount: stages.length,
    documentId,
    productName,
    domain,
    rtl: seeded.rtl,
    direction: seeded.direction,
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
