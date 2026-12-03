import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { searchNinerrComponents, NINERR_COMPONENT_CATEGORIES } from "@ninerr/component-sources";
import { ARCHETYPE_IDS, listSkills } from "@ninerr/design-intelligence";
import { MCP_TOOL_NAMES } from "@ninerr/mcp-protocol";
import { EXTENDED_CLI_COMMANDS } from "../packages/studio-host/src/cli.ts";
import { sdk } from "../packages/studio-host/src/index.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (relPath) => readFileSync(resolve(ROOT, relPath), "utf8");

test("README and docs reflect live verified capability counts and existing repository paths", () => {
  const readme = read("README.md");
  const sdkDoc = read("docs/SDK.md");
  const engineDoc = read("docs/ENGINE.md");

  assert.equal(5 + MCP_TOOL_NAMES.length, 62);
  assert.equal(searchNinerrComponents("").length, 48);
  assert.equal(NINERR_COMPONENT_CATEGORIES.length, 8);
  assert.equal(listSkills().length, 22);
  assert.equal(ARCHETYPE_IDS.length, 10);

  assert.match(readme, /48 native WCAG-AA components/);
  assert.match(readme, /48 editable, token-bound WCAG-AA native components across 8 categories/);
  assert.match(readme, /22 official Ninerr agent skills|22 official Ninerr skills/);
  assert.match(readme, /10 domain archetypes/);
  assert.match(sdkDoc, /22 official Ninerr agent design skills/);
  assert.match(sdkDoc, /48 WCAG-AA token-bound components across 8 categories/);
  assert.match(engineDoc, /22 official Ninerr skills/);

  const citedPaths = [
    ...readme.matchAll(/`((?:docs|benchmarks|packages|scripts)\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*)`/g),
  ].map((m) => m[1]);
  assert.ok(citedPaths.length >= 15);
  for (const rel of citedPaths) {
    assert.ok(existsSync(resolve(ROOT, rel)), `README cites missing path: ${rel}`);
  }
});

test("CLI commands in README and ENGINE docs match real ninerr commands", () => {
  const allowedTopCommands = new Set(["mcp", "doctor", "--version", ...EXTENDED_CLI_COMMANDS]);
  for (const docPath of ["README.md", "docs/ENGINE.md", "docs/MCP_CLIENTS.md", "benchmarks/COMPARATIVE.md"]) {
    const text = read(docPath);
    for (const match of text.matchAll(/(?:node\s+bin\/ninerr\.mjs|^ninerr)\s+([a-z-]+)/gm)) {
      assert.ok(allowedTopCommands.has(match[1]), `${docPath} documents unknown CLI subcommand: ${match[1]}`);
    }
  }
});

test("every symbol imported in docs/SDK.md exists on ninerr SDK exports", () => {
  const sdkDoc = read("docs/SDK.md");
  const importBlocks = [...sdkDoc.matchAll(/import\s+\{([^}]+)\}\s+from\s+["']@thehalfmoon\/ninerr(?:\/sdk)?["']/gu)];
  assert.ok(importBlocks.length >= 2, "expected SDK import examples in docs/SDK.md");
  for (const block of importBlocks) {
    const names = block[1]
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    assert.ok(names.length > 0);
    for (const sym of names) {
      assert.ok(Object.hasOwn(sdk, sym), `docs/SDK.md imports missing sdk symbol: ${sym}`);
    }
  }

  for (const bulletSym of [
    "DOMAIN_ARCHETYPES",
    "ARCHETYPE_IDS",
    "getDomainArchetype",
    "planDesignDirections",
    "evaluateTaste",
    "MOTION_TOKENS",
    "MOTION_PRESETS",
    "MOTION_PRESET_IDS",
    "compileMotionStylesheet",
    "compileMotionReact",
    "evaluateMotionFrequency",
    "lintMotionCss",
    "listSkills",
    "getSkill",
    "renderSkillMarkdown",
    "NINERR_COMPONENT_CATEGORIES",
    "searchNinerrComponents",
    "getNinerrComponent",
    "buildComponentOperations",
    "auditDesignSystem",
    "generateHighContrastMode",
    "planThemeMigration",
    "compileBreakpointsStylesheet",
    "planRegistryItemUpdate",
    "exportDtcgTokens",
    "planDtcgTokens",
    "STANDARD_VIEWPORTS",
    "discoverBrowser",
    "renderAndInspect",
    "diffPngBuffers",
    "buildCritiqueReport",
    "improveDesignInMemory",
    "WORKFLOW_STAGES",
    "runDesignWorkflow",
    "exportHtml",
    "exportJsx",
    "exportTailwind",
    "exportVue",
    "exportSvelte",
    "exportAstro",
    "importJsx",
    "analyzeCodebase",
    "verifyFunctionalInvariance",
    "verifyCssTokenPatchInvariance",
    "planRedesign",
    "applyRedesignPlan",
    "rollbackRedesign",
    "extractPatternsFromSource",
    "createLocalReferencePack",
    "writeLocalReferencePack",
    "listLocalReferencePacks",
    "BENCHMARK_CATEGORIES",
    "BENCHMARK_RUBRIC",
    "runBenchmarkSuite",
    "COMPARATIVE_SCHEMA",
    "COMPARATIVE_ARMS",
    "COMPARATIVE_TASKS",
    "runComparativeEvaluation",
    "BLINDED_EVAL_SCHEMA",
    "createBlindedEvaluationPack",
    "scoreBlindedEvaluationPack",
  ]) {
    assert.ok(Object.hasOwn(sdk, bulletSym), `docs/SDK.md capability missing on sdk: ${bulletSym}`);
  }

  // Verify the runnable offline quickstart example in docs/SDK.md behaves as documented.
  const plan = sdk.planDesignDirections({
    domain: "fintech",
    productName: "Treasury Desk",
    density: "compact",
  });
  const doc = sdk.createDocument({
    id: "doc-demo",
    name: "Treasury Desk",
    nodes: [{ id: "root", type: "frame", props: { tag: "main", style: { padding: "24px" } } }],
  });
  const vueSfc = sdk.exportVue(doc, "root");
  const patterns = sdk.extractPatternsFromSource({ html: "<main><h1>Ledger</h1></main>", css: ":root { --accent: #0f766e; }" });
  assert.equal(plan.directions.length, 3);
  assert.equal(vueSfc.componentName, "Layer");
  assert.equal(patterns.rightsPolicy, "observed-inspiration-only");
});
