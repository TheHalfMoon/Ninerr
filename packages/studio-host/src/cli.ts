// Extended Ninerr CLI subcommands dispatched from bin/ninerr.mjs (`ninerr design ...`,
// `ninerr motion ...`, `ninerr components ...`, `ninerr tokens ...`, and subsequent product commands).
// Pure local execution, zero network.
import { closeSync, constants, existsSync, fstatSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, realpathSync } from "node:fs";
import { basename, dirname, join, parse as parsePath, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import {
  NINERR_COMPONENT_CATEGORIES,
  buildComponentOperations,
  getNinerrComponent,
  searchNinerrComponents,
} from "@ninerr/component-sources";
import {
  ARCHETYPE_IDS,
  DOMAIN_ARCHETYPES,
  MOTION_PRESETS,
  MOTION_PRESET_IDS,
  MOTION_TOKENS,
  compileMotionReact,
  compileMotionStylesheet,
  evaluateMotionFrequency,
  evaluateTaste,
  getDomainArchetype,
  getSkill,
  lintMotionCss,
  listSkills,
  planDesignDirections,
  renderSkillMarkdown,
} from "@ninerr/design-intelligence";
import { compileTokens, createDocument, newDesignSystemProps, setToken } from "@ninerr/document-model";
import { applyTransaction } from "@ninerr/history";
import { LEGACY_PROJECT_DIRECTORY, createProject, openProject } from "@ninerr/persistence";
import {
  STANDARD_VIEWPORTS,
  buildCritiqueReport,
  discoverBrowser,
  improveDesignInMemory,
  renderAndInspect,
} from "@ninerr/vision";
import { BENCHMARK_CATEGORIES, BENCHMARK_RUBRIC, runBenchmarkSuite } from "./benchmark.ts";
import { exportAstro, exportHtml, exportJsx, exportSvelte, exportTailwind, exportVue } from "./code.ts";
import { auditDesignSystem, compileBreakpointsStylesheet, planRegistryItemUpdate } from "./design-system-ops.ts";
import { resolveProjectsFolder } from "./projects-folder.ts";
import { analyzeCodebase, applyRedesignPlan, assertNoSymlinkPath, assertWorkspaceRoot, planRedesign, rollbackRedesign } from "./redesign.ts";
import { captureUrlReferenceMetrics, createLocalReferencePack, ensureRealDirectory, extractPatternsFromSource, listLocalReferencePacks, validatePackFileName, writeLocalReferencePack } from "./research.ts";
import { exportDtcgTokens } from "./tokens-dtcg.ts";
import { writeTrustedBytes, writeTrustedFile } from "./trusted-file.ts";
import { runDesignWorkflow } from "./workflow.ts";

export interface CliRunOptions {
  version: string;
  binPath?: string;
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
}

export const EXTENDED_CLI_COMMANDS = Object.freeze(["design", "motion", "components", "tokens", "preview", "critique", "audit", "improve", "redesign", "init", "quickstart", "workflow", "connect", "export", "research", "benchmark"]);
const BOOLEAN_FLAGS = new Set(["json", "help", "allow-ambient", "vision", "dry-run", "reduced-motion", "force", "allow-network", "replace"]);
const MAX_CLI_FILE_BYTES = 2 * 1024 * 1024;
const FORBIDDEN_OBJECT_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const PROJECT_TITLE_MAX_LEN = 160;
const TITLE_DISALLOWED_RE = /[\u0000-\u001f\u007f-\u009f\u202A-\u202E\u2066-\u2069]/u;
const MAX_JSON_GUARD_DEPTH = 64;

function lstatOrNull(targetPath: string) {
  try {
    return lstatSync(targetPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "ENOENT") return null;
    throw error;
  }
}

function validateSafePathSegments(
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

function validateOutputFileTarget(rawOpt: string, flagLabel = "--out"): string {
  return validateSafePathSegments(rawOpt, flagLabel, "file");
}

function validateDirectoryTarget(rawOpt: string, flagLabel = "project directory"): string {
  return validateSafePathSegments(rawOpt, flagLabel, "dir");
}

function sanitizeProjectTitle(explicitName: string | undefined, derivedFallback: string): string {
  if (explicitName !== undefined) {
    if (TITLE_DISALLOWED_RE.test(explicitName)) {
      throw new Error("--name must not contain control or bidirectional override characters");
    }
    const trimmed = explicitName.trim();
    if (trimmed.length === 0 || trimmed.length > PROJECT_TITLE_MAX_LEN) {
      throw new Error(`--name must be 1..${PROJECT_TITLE_MAX_LEN} characters`);
    }
    return trimmed;
  }
  const cleaned = derivedFallback.replace(/[\u0000-\u001f\u007f-\u009f\u202A-\u202E\u2066-\u2069]/gu, " ").trim().slice(0, PROJECT_TITLE_MAX_LEN).trim();
  return cleaned.length > 0 ? cleaned : "Ninerr Project";
}

function checkLeafFileWritable(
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

function assertSafeJsonValue(value: unknown, label: string, depth = 0): void {
  if (depth > MAX_JSON_GUARD_DEPTH) {
    throw new Error(`${label} exceeds maximum JSON nesting depth`);
  }
  if (value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      assertSafeJsonValue(value[i], `${label}[${i}]`, depth + 1);
    }
    return;
  }
  for (const key of Object.getOwnPropertyNames(value)) {
    if (FORBIDDEN_OBJECT_KEYS.has(key)) {
      throw new Error(`${label} contains disallowed key ${JSON.stringify(key)}`);
    }
  }
  for (const key of Object.keys(value)) {
    assertSafeJsonValue((value as Record<string, unknown>)[key], `${label}.${key}`, depth + 1);
  }
}

function assertSafeJsonObject(value: unknown, label: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must contain a JSON object`);
  }
  assertSafeJsonValue(value, label, 0);
  return value as Record<string, unknown>;
}

function tomlQuote(value: string): string {
  return JSON.stringify(value).replace(/\u007f/gu, "\\u007F");
}

function parseTomlKeySequence(rawKeyText: string): string[] | null {
  const keys: string[] = [];
  let i = 0;
  const s = rawKeyText.trim();
  if (s.length === 0) return null;
  while (i < s.length) {
    while (i < s.length && (s[i] === " " || s[i] === "\t")) i += 1;
    if (i >= s.length) return null;
    const ch = s[i];
    if (ch === '"' || ch === "'") {
      const q = ch;
      i += 1;
      let val = "";
      let closed = false;
      while (i < s.length) {
        const c = s[i];
        if (q === '"' && c === "\\") {
          if (i + 1 >= s.length) return null;
          const esc = s[i + 1];
          if (esc === "n") val += "\n";
          else if (esc === "r") val += "\r";
          else if (esc === "t") val += "\t";
          else if (esc === "b") val += "\b";
          else if (esc === "f") val += "\f";
          else if (esc === "\\" || esc === '"') val += esc;
          else if (esc === "u" && i + 5 < s.length && /^[0-9a-fA-F]{4}$/u.test(s.slice(i + 2, i + 6))) {
            val += String.fromCodePoint(Number.parseInt(s.slice(i + 2, i + 6), 16));
            i += 4;
          } else if (esc === "U" && i + 9 < s.length && /^[0-9a-fA-F]{8}$/u.test(s.slice(i + 2, i + 10))) {
            val += String.fromCodePoint(Number.parseInt(s.slice(i + 2, i + 10), 16));
            i += 8;
          } else val += esc;
          i += 2;
          continue;
        }
        if (c === q) {
          i += 1;
          closed = true;
          break;
        }
        val += c;
        i += 1;
      }
      if (!closed) return null;
      keys.push(val);
    } else {
      const match = /^[A-Za-z0-9_-]+/u.exec(s.slice(i));
      if (!match) return null;
      keys.push(match[0]);
      i += match[0].length;
    }
    while (i < s.length && (s[i] === " " || s[i] === "\t")) i += 1;
    if (i >= s.length) break;
    if (s[i] !== ".") return null;
    i += 1;
  }
  return keys.length > 0 ? keys : null;
}

function scanTomlHeaderLine(line: string): string[] | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith("[")) return null;
  const isArray = trimmed.startsWith("[[");
  let pos = isArray ? 2 : 1;
  let quote: '"' | "'" | null = null;
  let end = -1;
  while (pos < trimmed.length) {
    const ch = trimmed[pos];
    if (quote !== null) {
      if (quote === '"' && ch === "\\") {
        pos += 2;
        continue;
      }
      if (ch === quote) quote = null;
      pos += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      pos += 1;
      continue;
    }
    if (ch === "#") return null;
    if (ch === "]") {
      if (isArray) {
        if (trimmed[pos + 1] === "]") {
          end = pos;
          pos += 2;
          break;
        }
        return null;
      }
      end = pos;
      pos += 1;
      break;
    }
    pos += 1;
  }
  if (end < 0) return null;
  const rest = trimmed.slice(pos).trim();
  if (rest !== "" && !rest.startsWith("#")) return null;
  return parseTomlKeySequence(trimmed.slice(isArray ? 2 : 1, end));
}

function findTopLevelTomlEquals(line: string): number {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote !== null) {
      if (quote === '"' && ch === "\\") {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "#") return -1;
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === "=") return i;
  }
  return -1;
}

function advanceTomlValueState(
  line: string,
  state: { multilineQuote: '"""' | "'''" | null; bracketDepth: number },
  startAt = 0,
): void {
  let i = startAt;
  let lineQuote: '"' | "'" | null = null;
  while (i < line.length) {
    if (state.multilineQuote === '"""') {
      if (line[i] === "\\") {
        i += 2;
        continue;
      }
      if (line.startsWith('"""', i)) {
        i += 3;
        while (line[i] === '"' && i < line.length) i += 1;
        state.multilineQuote = null;
        continue;
      }
      i += 1;
      continue;
    }
    if (state.multilineQuote === "'''") {
      if (line.startsWith("'''", i)) {
        i += 3;
        while (line[i] === "'" && i < line.length) i += 1;
        state.multilineQuote = null;
        continue;
      }
      i += 1;
      continue;
    }
    if (lineQuote !== null) {
      if (lineQuote === '"' && line[i] === "\\") {
        i += 2;
        continue;
      }
      if (line[i] === lineQuote) lineQuote = null;
      i += 1;
      continue;
    }
    const ch = line[i];
    if (ch === "#") break;
    if (line.startsWith('"""', i)) {
      state.multilineQuote = '"""';
      i += 3;
      continue;
    }
    if (line.startsWith("'''", i)) {
      state.multilineQuote = "'''";
      i += 3;
      continue;
    }
    if (ch === '"' || ch === "'") {
      lineQuote = ch;
      i += 1;
      continue;
    }
    if (ch === "[" || ch === "{") state.bracketDepth += 1;
    else if ((ch === "]" || ch === "}") && state.bracketDepth > 0) state.bracketDepth -= 1;
    i += 1;
  }
}

function patchCodexTomlConfig(
  existingText: string | null,
  snippet: string,
  configPath: string,
  replace: boolean,
): string | { conflict: string } {
  if (existingText === null || existingText.trim() === "") {
    return snippet;
  }
  const normalized = existingText.replace(/\r\n?/gu, "\n");
  const rawLines = normalized.split("\n");
  if (rawLines.length > 0 && rawLines[rawLines.length - 1] === "") rawLines.pop();

  const state: { multilineQuote: '"""' | "'''" | null; bracketDepth: number } = {
    multilineQuote: null,
    bracketDepth: 0,
  };
  let currentTableKeys: string[] = [];
  let activeNinerrSectionStart: number | null = null;
  let activeNinerrAssignStart: number | null = null;
  const ninerrTableRanges: Array<{ start: number; end: number }> = [];
  const ninerrInlineRanges: Array<{ start: number; end: number }> = [];

  for (let i = 0; i < rawLines.length; i += 1) {
    const line = rawLines[i];
    if (state.multilineQuote === null && state.bracketDepth === 0) {
      if (activeNinerrAssignStart !== null) {
        ninerrInlineRanges.push({ start: activeNinerrAssignStart, end: i });
        activeNinerrAssignStart = null;
      }
      const headerKeys = scanTomlHeaderLine(line);
      if (headerKeys !== null) {
        if (activeNinerrSectionStart !== null) {
          ninerrTableRanges.push({ start: activeNinerrSectionStart, end: i });
          activeNinerrSectionStart = null;
        }
        currentTableKeys = headerKeys;
        if (headerKeys[0] === "mcp_servers" && headerKeys[1] === "ninerr") {
          activeNinerrSectionStart = i;
        }
        continue;
      }
      const eqIdx = findTopLevelTomlEquals(line);
      if (eqIdx >= 0) {
        const lhsKeys = parseTomlKeySequence(line.slice(0, eqIdx));
        const fullKeys = lhsKeys ? [...currentTableKeys, ...lhsKeys] : [];
        advanceTomlValueState(line, state, eqIdx + 1);
        if (activeNinerrSectionStart === null && fullKeys[0] === "mcp_servers" && fullKeys[1] === "ninerr") {
          if (state.multilineQuote === null && state.bracketDepth === 0) {
            ninerrInlineRanges.push({ start: i, end: i + 1 });
          } else {
            activeNinerrAssignStart = i;
          }
        }
        continue;
      }
      advanceTomlValueState(line, state, 0);
      continue;
    }
    advanceTomlValueState(line, state, 0);
  }
  if (activeNinerrAssignStart !== null) {
    ninerrInlineRanges.push({ start: activeNinerrAssignStart, end: rawLines.length });
  }
  if (activeNinerrSectionStart !== null) {
    ninerrTableRanges.push({ start: activeNinerrSectionStart, end: rawLines.length });
  }

  if (ninerrTableRanges.length === 0 && ninerrInlineRanges.length === 0) {
    return `${existingText.trimEnd()}\n\n${snippet}`;
  }
  if (!replace) {
    return {
      conflict: `ninerr connect: ${configPath} already defines [mcp_servers.ninerr] (pass --replace to overwrite)\n`,
    };
  }

  const snippetLines = snippet.trimEnd().split("\n");
  const removeMask = new Uint8Array(rawLines.length);
  for (const r of ninerrTableRanges) {
    for (let k = r.start; k < r.end; k += 1) removeMask[k] = 1;
  }
  for (const r of ninerrInlineRanges) {
    for (let k = r.start; k < r.end; k += 1) removeMask[k] = 1;
  }

  const insertAt = ninerrTableRanges.length > 0 ? ninerrTableRanges[0].start : null;
  const outLines: string[] = [];
  let inserted = false;
  for (let i = 0; i < rawLines.length; i += 1) {
    if (insertAt !== null && !inserted && i === insertAt) {
      if (outLines.length > 0 && outLines[outLines.length - 1] !== "") outLines.push("");
      outLines.push(...snippetLines);
      inserted = true;
    }
    if (removeMask[i] === 0) {
      if (inserted && outLines[outLines.length - 1] !== "" && rawLines[i].trim() !== "" && i > 0 && removeMask[i - 1] === 1) {
        outLines.push("");
      }
      outLines.push(rawLines[i]);
    }
  }
  if (!inserted) {
    if (outLines.length > 0 && outLines[outLines.length - 1].trim() !== "") outLines.push("");
    outLines.push(...snippetLines);
  }
  while (outLines.length > 0 && outLines[outLines.length - 1] === "") outLines.pop();
  return `${outLines.join("\n")}\n`;
}

function buildDomainSeededDocument({
  title,
  domain,
  themePreference = "system",
  documentId = `doc-${randomUUID().slice(0, 12)}`,
}: {
  title: string;
  domain: string;
  themePreference?: "light" | "dark" | "system";
  documentId?: string;
}) {
  if (!ARCHETYPE_IDS.includes(domain as any)) {
    throw new Error(`unknown domain ${JSON.stringify(domain)} (choose ${ARCHETYPE_IDS.join(", ")})`);
  }
  const planned = planDesignDirections({
    domain,
    productName: title,
    density: DOMAIN_ARCHETYPES[domain as keyof typeof DOMAIN_ARCHETYPES]?.defaultDensity ?? "balanced",
    themePreference,
  });
  const dir = planned.directions[0];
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
    density: DOMAIN_ARCHETYPES[domain as keyof typeof DOMAIN_ARCHETYPES]?.defaultDensity ?? "balanced",
    themePreference,
    aestheticDirection: dir.name,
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
          },
          stylesheet: bpCss,
        },
        children: [],
      },
    ],
  });
  let txSeq = 0;
  const applyOps = (ops: any[]) => {
    if (!Array.isArray(ops) || ops.length === 0) return;
    txSeq += 1;
    doc = applyTransaction(doc, {
      id: `cli-init-tx-${txSeq}`,
      actor: "ninerr-cli",
      operations: ops,
    }).document;
  };
  for (const tok of dir.tokens) {
    applyOps(setToken(doc, {
      name: tok.name,
      type: tok.type,
      collection: "theme",
      values: { light: tok.light, dark: tok.dark ?? tok.light },
      ...(tok.description ? { description: tok.description } : {}),
    }));
  }
  return { doc, direction: dir.name, tokenCount: dir.tokens.length };
}

function formatDocumentExport(doc: any, targetId: string, format: string): { text: string; componentName: string; layers: number } {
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

function readBoundedTextFile(filePath: string, commandLabel: string): string {
  const pre = lstatOrNull(filePath);
  if (pre !== null && (pre.isSymbolicLink() || !pre.isFile())) {
    throw new Error(`${commandLabel}: ${JSON.stringify(filePath)} must be a regular non-symlink file`);
  }
  const flags =
    constants.O_RDONLY |
    (typeof constants.O_NOFOLLOW === "number" ? constants.O_NOFOLLOW : 0) |
    (typeof constants.O_NONBLOCK === "number" ? constants.O_NONBLOCK : 0);
  const fd = openSync(filePath, flags);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile()) {
      throw new Error(`${commandLabel}: ${JSON.stringify(filePath)} is not a regular file`);
    }
    if (stat.size > MAX_CLI_FILE_BYTES) {
      throw new Error(`${commandLabel}: ${JSON.stringify(filePath)} exceeds ${MAX_CLI_FILE_BYTES} bytes`);
    }
    const buf = Buffer.allocUnsafe(MAX_CLI_FILE_BYTES + 1);
    let total = 0;
    while (total < buf.length) {
      const n = readSync(fd, buf, total, buf.length - total, null);
      if (n === 0) break;
      total += n;
      if (total > MAX_CLI_FILE_BYTES) {
        throw new Error(`${commandLabel}: ${JSON.stringify(filePath)} exceeds ${MAX_CLI_FILE_BYTES} bytes`);
      }
    }
    return buf.subarray(0, total).toString("utf8");
  } finally {
    closeSync(fd);
  }
}

function parseFlags(argv: string[]) {
  const positionals: string[] = [];
  const flags: Record<string, string | boolean> = Object.create(null);
  let afterDoubleDash = false;
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (afterDoubleDash) {
      positionals.push(token);
      continue;
    }
    if (token === "--") {
      afterDoubleDash = true;
      continue;
    }
    if (token.startsWith("--")) {
      const eq = token.indexOf("=");
      if (eq > 2) {
        flags[token.slice(2, eq)] = token.slice(eq + 1);
      } else {
        const key = token.slice(2);
        if (BOOLEAN_FLAGS.has(key)) {
          flags[key] = true;
        } else {
          const next = argv[i + 1];
          if (next !== undefined && !next.startsWith("--")) {
            flags[key] = next;
            i += 1;
          } else {
            flags[key] = true;
          }
        }
      }
    } else {
      positionals.push(token);
    }
  }
  return { positionals, flags };
}

function designHelp(): string {
  return [
    "Ninerr Design Intelligence CLI:",
    "  ninerr design archetypes [--json]",
    "  ninerr design archetype <id> [--json]",
    "  ninerr design plan --domain <domain> --name <product> [--density compact|balanced|spacious] [--theme light|dark|system] [--json]",
    "  ninerr design skills [list [--query <text>] | show <id> | render <id>] [--json]",
    "",
  ].join("\n");
}

function motionHelp(): string {
  return [
    "Ninerr Motion System CLI:",
    "  ninerr motion presets [--json]",
    "  ninerr motion compile --presets <id,id,...> [--selector <css>] [--json]",
    "  ninerr motion react <presetId> [--json]",
    "  ninerr motion lint <file.css> [--allow-ambient] [--json]",
    "  ninerr motion frequency --trigger <name> --preset <id> [--daily-uses <n>] [--json]",
    "",
  ].join("\n");
}

function componentsHelp(): string {
  return [
    "Ninerr Native Components CLI:",
    "  ninerr components list [--category <category>] [--query <text>] [--json]",
    "  ninerr components show <id> [--json]",
    "",
  ].join("\n");
}

function tokensHelp(): string {
  return [
    "Ninerr Design Systems CLI:",
    "  ninerr tokens audit <project-folder> [--json]",
    "  ninerr tokens merge --base <file> --local <file> --upstream <file> [--json]",
    "",
  ].join("\n");
}

function visionHelp(): string {
  return [
    "Ninerr Vision & Critic CLI:",
    "  ninerr preview <project-folder> [--node <id>] [--viewports mobile,desktop] [--out <dir>] [--scheme light|dark] [--reduced-motion] [--json]",
    "  ninerr critique <project-folder> [--node <id>] [--vision] [--viewports mobile,desktop] [--json]",
    "  ninerr audit <project-folder> [--node <id>] [--vision] [--json]",
    "  ninerr improve <project-folder> [--node <id>] [--max-iterations 3] [--vision] [--dry-run] [--json]",
    "",
  ].join("\n");
}

/** Run an extended `ninerr` subcommand; returns process exit code (0 on success, 2 on usage error). */
export async function runCliCommand(command: string, args: string[], options: CliRunOptions): Promise<number> {
  const out = options.stdout ?? ((text: string) => process.stdout.write(text));
  const err = options.stderr ?? ((text: string) => process.stderr.write(text));
  const { positionals, flags } = parseFlags(args);
  const asJson = flags.json === true;

  try {
    if (command === "design") {
      const sub = positionals[0];
      if (!sub || sub === "help" || flags.help === true) {
        out(designHelp());
        return 0;
      }
      if (sub === "archetypes") {
        const items = ARCHETYPE_IDS.map((id) => ({
          id,
          title: DOMAIN_ARCHETYPES[id].title,
          summary: DOMAIN_ARCHETYPES[id].summary,
          defaultDensity: DOMAIN_ARCHETYPES[id].defaultDensity,
          defaultTheme: DOMAIN_ARCHETYPES[id].defaultTheme,
        }));
        if (asJson) {
          out(`${JSON.stringify({ archetypes: items }, null, 2)}\n`);
        } else {
          for (const item of items) {
            out(`${item.id.padEnd(20)} ${item.title} (${item.defaultDensity}, ${item.defaultTheme})\n`);
          }
        }
        return 0;
      }
      if (sub === "plan") {
        const domain = typeof flags.domain === "string" ? flags.domain : "enterprise-saas";
        const productName = typeof flags.name === "string" ? flags.name : "Untitled Product";
        const brief: Record<string, unknown> = { productName, domain };
        if (typeof flags.density === "string") brief.density = flags.density;
        if (typeof flags.theme === "string") brief.themePreference = flags.theme;
        if (typeof flags.audience === "string") brief.audience = flags.audience;
        const plan = planDesignDirections(brief);
        if (asJson) {
          out(`${JSON.stringify(plan, null, 2)}\n`);
        } else {
          out(`Product: ${plan.brief.productName} (${plan.archetype.title})\n`);
          out(`Recommended direction: ${plan.recommendedDirectionId}\n\n`);
          for (const dir of plan.directions) {
            out(`- ${dir.id}: ${dir.name}\n  ${dir.posture}\n  Tokens: ${dir.tokens.length}\n`);
          }
        }
        return 0;
      }
      if (sub === "skills") {
        const action = positionals[1] ?? "list";
        if (action === "list") {
          const query = typeof flags.query === "string" ? flags.query : "";
          const skills = listSkills(query);
          if (asJson) {
            out(`${JSON.stringify({ skills }, null, 2)}\n`);
          } else {
            for (const skill of skills) out(`${skill.id.padEnd(24)} ${skill.title} - ${skill.summary}\n`);
          }
          return 0;
        }
        if (action === "show" || action === "render") {
          const id = positionals[2];
          if (!id) {
            err(`ninerr design skills ${action}: specify a skill id\n`);
            return 2;
          }
          const skill = getSkill(id);
          if (!skill) {
            err(`ninerr design skills: unknown skill ${JSON.stringify(id)}\n`);
            return 2;
          }
          if (action === "render") {
            out(renderSkillMarkdown(skill));
          } else if (asJson) {
            out(`${JSON.stringify(skill, null, 2)}\n`);
          } else {
            out(`${skill.title} (${skill.id})\n${skill.summary}\nTools: ${skill.recommendedTools.join(", ")}\n`);
          }
          return 0;
        }
        err(`ninerr design skills: unknown action ${JSON.stringify(action)}\n${designHelp()}`);
        return 2;
      }
      if (sub === "archetype") {
        const id = positionals[1];
        if (!id) {
          err("ninerr design archetype: specify a domain id\n");
          return 2;
        }
        if (!Object.hasOwn(DOMAIN_ARCHETYPES, id)) {
          err(`ninerr design archetype: unknown domain id ${JSON.stringify(id)}; valid ids: ${ARCHETYPE_IDS.join(", ")}\n`);
          return 2;
        }
        const arch = getDomainArchetype(id);
        out(`${JSON.stringify(arch, null, 2)}\n`);
        return 0;
      }
      err(`ninerr design: unknown subcommand ${JSON.stringify(sub)}\n${designHelp()}`);
      return 2;
    }

    if (command === "motion") {
      const sub = positionals[0];
      if (!sub || sub === "help" || flags.help === true) {
        out(motionHelp());
        return 0;
      }
      if (sub === "presets") {
        const presets = MOTION_PRESET_IDS.map((id) => ({
          id,
          trigger: MOTION_PRESETS[id].trigger,
          duration: MOTION_PRESETS[id].duration,
          easing: MOTION_PRESETS[id].easing,
          properties: MOTION_PRESETS[id].properties,
          summary: MOTION_PRESETS[id].summary,
        }));
        if (asJson) {
          out(`${JSON.stringify({ tokens: MOTION_TOKENS, presets }, null, 2)}\n`);
        } else {
          for (const preset of presets) out(`${preset.id.padEnd(20)} ${preset.duration.padEnd(28)} ${preset.summary}\n`);
        }
        return 0;
      }
      if (sub === "compile") {
        const raw = typeof flags.presets === "string" ? flags.presets : positionals[1] ?? "";
        const presetIds = raw.split(",").map((s) => s.trim()).filter(Boolean);
        if (presetIds.length === 0) {
          err("ninerr motion compile: pass --presets hover,focus,press\n");
          return 2;
        }
        const selector = typeof flags.selector === "string" ? flags.selector : ".ninerr-motion";
        const compiled = compileMotionStylesheet({ presetIds, selector });
        out(asJson ? `${JSON.stringify(compiled, null, 2)}\n` : `${compiled.css}\n`);
        return 0;
      }
      if (sub === "react") {
        const id = positionals[1];
        if (!id) {
          err("ninerr motion react: specify a preset id\n");
          return 2;
        }
        out(`${JSON.stringify(compileMotionReact(id), null, 2)}\n`);
        return 0;
      }
      if (sub === "lint") {
        const filePath = positionals[1];
        if (!filePath) {
          err("ninerr motion lint: specify a CSS file path\n");
          return 2;
        }
        const cssText = readBoundedTextFile(filePath, "ninerr motion lint");
        const findings = lintMotionCss(cssText, { allowAmbient: flags["allow-ambient"] === true });
        if (asJson) {
          out(`${JSON.stringify({ file: filePath, findings }, null, 2)}\n`);
        } else if (findings.length === 0) {
          out(`ok  ${filePath}: 0 motion issues\n`);
        } else {
          for (const f of findings) out(`${f.severity.toUpperCase().padEnd(8)} ${f.ruleId}: ${f.message}\n`);
        }
        return findings.some((f) => f.severity === "error") ? 1 : 0;
      }
      if (sub === "frequency") {
        const trigger = typeof flags.trigger === "string" ? flags.trigger : "";
        const presetId = typeof flags.preset === "string" ? flags.preset : "";
        const dailyUses = typeof flags["daily-uses"] === "string" ? Number(flags["daily-uses"]) : null;
        const result = evaluateMotionFrequency({ trigger, presetId, dailyUses: Number.isFinite(dailyUses) ? dailyUses : null });
        out(`${JSON.stringify(result, null, 2)}\n`);
        return result.allowed ? 0 : 1;
      }
      err(`ninerr motion: unknown subcommand ${JSON.stringify(sub)}\n${motionHelp()}`);
      return 2;
    }

    if (command === "components") {
      const sub = positionals[0];
      if (!sub || sub === "help" || flags.help === true) {
        out(componentsHelp());
        return 0;
      }
      if (sub === "list") {
        if (flags.category === true) {
          err("ninerr components list: --category requires a category value\n");
          return 2;
        }
        if (flags.query === true) {
          err("ninerr components list: --query requires a search query\n");
          return 2;
        }
        const category = typeof flags.category === "string" ? flags.category : "";
        const query = typeof flags.query === "string" ? flags.query : "";
        const components = searchNinerrComponents({ category, query });
        if (asJson) {
          out(`${JSON.stringify({ categories: NINERR_COMPONENT_CATEGORIES, components }, null, 2)}\n`);
        } else {
          for (const c of components) out(`${c.id.padEnd(22)} ${c.category.padEnd(22)} ${c.summary}\n`);
        }
        return 0;
      }
      if (sub === "show") {
        const raw = positionals[1];
        if (!raw) {
          err("ninerr components show: specify a component id\n");
          return 2;
        }
        const id = raw.startsWith("ninerr:") ? raw.slice(7) : raw;
        const component = getNinerrComponent(id);
        if (!component) {
          err(`ninerr components show: unknown component ${JSON.stringify(raw)}\n`);
          return 2;
        }
        if (asJson) {
          out(`${JSON.stringify(component, null, 2)}\n`);
        } else {
          out(`${component.name} (ninerr:${component.id}) [${component.category}]\n${component.summary}\nVariants: ${component.variants.join(", ")}\n`);
        }
        return 0;
      }
      err(`ninerr components: unknown subcommand ${JSON.stringify(sub)}\n${componentsHelp()}`);
      return 2;
    }

    if (command === "tokens") {
      const sub = positionals[0];
      if (!sub || sub === "help" || flags.help === true) {
        out(tokensHelp());
        return 0;
      }
      if (sub === "audit") {
        const projectDir = positionals[1];
        if (!projectDir) {
          err("ninerr tokens audit: specify a Ninerr project folder\n");
          return 2;
        }
        const opened = openProject(resolve(projectDir), { owner: "ninerr-cli-audit", at: new Date().toISOString() });
        let report;
        try {
          report = auditDesignSystem(opened.document);
        } finally {
          opened.close();
        }
        if (asJson) {
          out(`${JSON.stringify(report, null, 2)}\n`);
        } else {
          out(`Tokens: ${report.tokenCount} across ${report.collectionCount} collection(s), ${report.modeCount} mode(s)\n`);
          out(`Errors: ${report.summary.errors}, Warnings: ${report.summary.warnings}, Info: ${report.summary.info}\n`);
          for (const f of report.findings) out(`${f.severity.toUpperCase().padEnd(8)} ${f.ruleId}: ${f.message}\n`);
        }
        return report.summary.errors > 0 ? 1 : 0;
      }
      if (sub === "merge") {
        const basePath = typeof flags.base === "string" ? flags.base : "";
        const localPath = typeof flags.local === "string" ? flags.local : "";
        const upstreamPath = typeof flags.upstream === "string" ? flags.upstream : "";
        if (!basePath || !localPath || !upstreamPath) {
          err("ninerr tokens merge: specify --base, --local, and --upstream file paths\n");
          return 2;
        }
        const plan = planRegistryItemUpdate({
          baseContent: readBoundedTextFile(basePath, "ninerr tokens merge"),
          localContent: readBoundedTextFile(localPath, "ninerr tokens merge"),
          upstreamContent: readBoundedTextFile(upstreamPath, "ninerr tokens merge"),
        });
        if (asJson) {
          out(`${JSON.stringify(plan, null, 2)}\n`);
        } else if (plan.status === "conflict") {
          out(`CONFLICT (${plan.conflicts.length} conflict region(s))\n`);
        } else {
          out(`${plan.mergedContent}`);
        }
        return plan.status === "conflict" ? 1 : 0;
      }
      err(`ninerr tokens: unknown subcommand ${JSON.stringify(sub)}\n${tokensHelp()}`);
      return 2;
    }

    if (command === "preview" || command === "critique" || command === "audit" || command === "improve") {
      const projectDir = positionals[0];
      if (!projectDir || projectDir === "help" || flags.help === true) {
        out(visionHelp());
        return 0;
      }
      if (flags.node === true) { err(`ninerr ${command}: --node requires a node id\n`); return 2; }
      if (flags.viewports === true) { err(`ninerr ${command}: --viewports requires a comma-separated viewport list\n`); return 2; }
      if (flags.out === true) { err(`ninerr ${command}: --out requires a directory path\n`); return 2; }
      if (flags.scheme === true) { err(`ninerr ${command}: --scheme requires light or dark\n`); return 2; }
      if (flags["max-iterations"] === true) { err(`ninerr ${command}: --max-iterations requires an integer from 1 to 5\n`); return 2; }

      const validVps = Object.keys(STANDARD_VIEWPORTS);
      const rawVps = [...new Set(
        typeof flags.viewports === "string"
          ? flags.viewports.split(",").map((s) => s.trim()).filter(Boolean)
          : ["mobile", "desktop"],
      )];
      if (rawVps.length === 0 || rawVps.some((v) => !validVps.includes(v))) {
        err(`ninerr ${command}: invalid viewports; valid ids: ${validVps.join(", ")}\n`);
        return 2;
      }
      const scheme = typeof flags.scheme === "string" ? flags.scheme : "light";
      if (scheme !== "light" && scheme !== "dark") {
        err(`ninerr ${command}: --scheme must be light or dark\n`);
        return 2;
      }
      const maxIterations = typeof flags["max-iterations"] === "string" ? Number(flags["max-iterations"]) : 3;
      if (command === "improve" && (!Number.isInteger(maxIterations) || maxIterations < 1 || maxIterations > 5)) {
        err("ninerr improve: --max-iterations must be an integer from 1 to 5\n");
        return 2;
      }

      const resolvedProject = resolve(projectDir);
      const opened = openProject(resolvedProject, { owner: `ninerr-cli-${command}`, at: new Date().toISOString() });
      try {
        const doc = opened.document as any;
        const explicitNode = typeof flags.node === "string" ? flags.node : null;
        if (explicitNode !== null && !Object.hasOwn(doc.nodes, explicitNode)) {
          err(`ninerr ${command}: node ${JSON.stringify(explicitNode)} not found\n`);
          return 2;
        }
        const targetNode = explicitNode ?? (doc.rootIds ?? []).find((id: string) => doc.nodes[id]?.type !== "design-system") ?? null;

        if (command === "preview") {
          if (!targetNode) {
            err("ninerr preview: project has no renderable frame or element\n");
            return 2;
          }
          // Validate output directory BEFORE launching Chromium.
          const isDefaultOut = typeof flags.out !== "string";
          const exportsDir = join(resolvedProject, "exports");
          const outDir = resolve(isDefaultOut ? join(exportsDir, "previews") : (flags.out as string));
          if (isDefaultOut) {
            for (const dir of [exportsDir, outDir]) {
              const st = lstatOrNull(dir);
              if (st !== null && (st.isSymbolicLink() || !st.isDirectory())) {
                err(`ninerr preview: ${dir} is a link or not a directory\n`);
                return 2;
              }
            }
          } else {
            const st = lstatOrNull(outDir);
            if (st !== null && (st.isSymbolicLink() || !st.isDirectory())) {
              err(`ninerr preview: ${outDir} is not a real directory\n`);
              return 2;
            }
          }

          let browserPath: string | null = null;
          try {
            browserPath = discoverBrowser();
          } catch (error) {
            err(`ninerr preview: ${error instanceof Error ? error.message : String(error)}\n`);
            return 1;
          }
          if (!browserPath) {
            err("ninerr preview: no local Chromium, Chrome, or Edge browser found (set NINERR_BROWSER)\n");
            return 1;
          }
          const { html } = exportHtml(doc, targetNode, { includeNodeIds: true });
          const rendered = await renderAndInspect({
            html,
            viewports: rawVps,
            colorScheme: scheme,
            reducedMotion: flags["reduced-motion"] === true ? "reduce" : "no-preference",
            captureScreenshot: true,
            fullPage: true,
            browserPath,
          });

          if (isDefaultOut) mkdirSync(exportsDir, { recursive: true, mode: 0o700 });
          mkdirSync(outDir, { recursive: true, mode: 0o700 });
          if (isDefaultOut) {
            for (const dir of [exportsDir, outDir]) {
              const st = lstatOrNull(dir);
              if (!st || st.isSymbolicLink() || !st.isDirectory()) {
                err(`ninerr preview: ${dir} is a link or not a directory\n`);
                return 2;
              }
            }
            if (realpathSync(outDir) !== join(realpathSync(resolvedProject), "exports", "previews")) {
              err("ninerr preview: default exports/previews resolves outside the project\n");
              return 2;
            }
          } else {
            const st = lstatOrNull(outDir);
            if (!st || st.isSymbolicLink() || !st.isDirectory()) {
              err(`ninerr preview: ${outDir} is not a real directory\n`);
              return 2;
            }
          }
          const realOutDir = realpathSync(outDir);
          const files = [];
          for (const cap of rendered.captures) {
            const p = join(realOutDir, `preview-${cap.viewport.id}.png`);
            const st = lstatOrNull(p);
            if (st !== null && (st.isSymbolicLink() || !st.isFile())) {
              err(`ninerr preview: refusing to overwrite symbolic link or non-regular file ${p}\n`);
              return 2;
            }
            writeTrustedBytes(p, cap.pngBuffer);
            files.push({ viewport: cap.viewport.id, path: p, bytes: cap.bytes, horizontalOverflow: cap.telemetry?.horizontalOverflow ?? false });
          }
          if (asJson) {
            out(`${JSON.stringify({ nodeId: targetNode, egressBlocked: rendered.egress.totalBlocked, files }, null, 2)}\n`);
          } else {
            for (const f of files) out(`ok  ${f.viewport.padEnd(16)} ${f.path} (${f.bytes} bytes)\n`);
          }
          return 0;
        }

        let visionBrowser: string | null = null;
        let visionNote: string | null = null;
        if (flags.vision === true) {
          try {
            visionBrowser = discoverBrowser();
            if (!visionBrowser) {
              visionNote = "No local Chromium/Chrome/Edge browser found; continuing with static analysis only.";
              err(`ninerr ${command}: warning: ${visionNote}\n`);
            }
          } catch (error) {
            visionNote = `${error instanceof Error ? error.message : String(error)}; continuing with static analysis only.`;
            err(`ninerr ${command}: warning: ${visionNote}\n`);
          }
        }
        const visionUsed = flags.vision === true && visionBrowser !== null;

        const evaluateDoc = async (candidate: any) => {
          const taste = evaluateTaste(candidate, { rootId: explicitNode });
          const sys = auditDesignSystem(candidate);
          let captures: any[] = [];
          if (visionUsed && visionBrowser) {
            const renderTarget = explicitNode ?? (candidate.rootIds ?? []).find((id: string) => candidate.nodes[id]?.type !== "design-system") ?? null;
            if (renderTarget) {
              const { html } = exportHtml(candidate, renderTarget, { includeNodeIds: true });
              const res = await renderAndInspect({ html, viewports: rawVps, colorScheme: scheme, captureScreenshot: false, browserPath: visionBrowser });
              captures = res.captures;
            }
          }
          return buildCritiqueReport({
            document: candidate,
            rootId: explicitNode,
            tasteFindings: taste.findings,
            systemFindings: sys.hasDesignSystem ? sys.findings : [],
            visionCaptures: captures,
          });
        };

        if (command === "critique" || command === "audit") {
          const report = await evaluateDoc(doc);
          if (asJson) {
            out(`${JSON.stringify({ visionUsed, ...(visionNote ? { visionNote } : {}), ...report }, null, 2)}\n`);
          } else {
            out(`Findings: ${report.summary.total} (errors: ${report.summary.errors}, warnings: ${report.summary.warnings}, info: ${report.summary.info}, score: ${report.summary.defectScore})\n`);
            for (const f of report.findings) out(`${f.severity.toUpperCase().padEnd(8)} [${f.kind}] ${f.ruleId}: ${f.message}\n`);
          }
          return report.summary.errors > 0 ? 1 : 0;
        }

        const improved = await improveDesignInMemory(doc, {
          maxIterations,
          evaluate: (candidate) => evaluateDoc(candidate),
        });
        let committedRevision: number | null = null;
        if (flags["dry-run"] !== true && improved.operations.length > 0) {
          const result = opened.commit({
            id: `tx-cli-improve-${randomUUID().slice(0, 12)}`,
            baseRevision: doc.revision,
            actor: "ninerr-cli",
            actorKind: "user",
            intent: `Improve design (${improved.baseline.defectScore} -> ${improved.final.defectScore})`,
            timestamp: new Date().toISOString(),
            operations: improved.operations,
          });
          committedRevision = result.revision;
        }
        if (asJson) {
          out(`${JSON.stringify({ ...improved, visionUsed, ...(visionNote ? { visionNote } : {}), dryRun: flags["dry-run"] === true, committedRevision }, null, 2)}\n`);
        } else {
          out(`Score: ${improved.baseline.defectScore} -> ${improved.final.defectScore} (${improved.iterationsRun} pass(es), ${improved.operations.length} node update(s)${flags["dry-run"] === true ? ", dry-run" : ""})\n`);
        }
        return 0;
      } finally {
        opened.close();
      }
    }

    if (command === "redesign") {
      const sub = positionals[0];
      if (!sub || sub === "help" || flags.help === true) {
        out([
          "Ninerr Existing-App Redesign CLI:",
          "  ninerr redesign inspect <workspace> [--json]",
          "  ninerr redesign plan <workspace> [--tokens <json-file>] [--classes <json-file>] [--files <a,b>] [--out <plan.json>] [--json]",
          "  ninerr redesign apply <workspace> --plan <plan.json> [--expected-token <sha>] [--journal <dir>] [--json]",
          "  ninerr redesign rollback <workspace> --run <runId> [--journal <dir>] [--force] [--json]",
        ].join("\n") + "\n");
        return 0;
      }
      const workspaceArg = positionals[1];
      if (!workspaceArg) {
        err(`ninerr redesign ${sub}: workspace folder path is required\n`);
        return 2;
      }
      const projectsPath = resolveProjectsFolder().path;
      const workspaceRoot = assertWorkspaceRoot(workspaceArg, projectsPath);
      const requireStringOption = (name: string): string | undefined => {
        if (!Object.hasOwn(flags, name)) return undefined;
        const val = flags[name];
        if (typeof val !== "string" || val.trim() === "") {
          throw new Error(`--${name} requires a non-empty value`);
        }
        return val.trim();
      };
      const defaultJournalDir = () => {
        const custom = requireStringOption("journal");
        return custom !== undefined ? resolve(custom) : join(projectsPath, ".ninerr-redesign-journals");
      };

      if (sub === "inspect") {
        const analysis = analyzeCodebase(workspaceRoot);
        if (asJson) {
          out(`${JSON.stringify(analysis, null, 2)}\n`);
        } else {
          out(`Workspace: ${analysis.workspaceRoot}\n`);
          out(`Project: ${analysis.projectName ?? "(unnamed)"}\n`);
          out(`Frameworks: ${analysis.frameworks.join(", ")}\n`);
          out(`Styling: ${analysis.styling.join(", ") || "none detected"}\n`);
          out(`Files: ${analysis.counts.scannedFiles} scanned (${analysis.counts.cssFiles} CSS, ${analysis.counts.componentFiles} code, ${analysis.counts.routeFiles} routes)\n`);
          out(`Contracts: ${analysis.counts.cssTokens} CSS tokens, ${analysis.counts.hooks} hooks, ${analysis.counts.handlers} handlers, ${analysis.counts.testIds} data-testid attrs\n`);
        }
        return 0;
      }

      if (sub === "plan") {
        const readJsonObject = (flagName: string): Record<string, string> => {
          const val = requireStringOption(flagName);
          if (val === undefined) return {};
          const parsed = JSON.parse(readBoundedTextFile(resolve(val), `ninerr redesign plan --${flagName}`));
          if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
            throw new Error(`--${flagName} must point to a JSON object`);
          }
          return parsed as Record<string, string>;
        };
        const cssTokenUpdates = readJsonObject("tokens");
        const jsxClassReplacements = readJsonObject("classes");
        const filesOpt = requireStringOption("files");
        const files = filesOpt !== undefined ? filesOpt.split(",").map((s) => s.trim()).filter(Boolean) : [];
        if (Object.keys(cssTokenUpdates).length === 0 && Object.keys(jsxClassReplacements).length === 0) {
          err("ninerr redesign plan: provide --tokens <json-file> and/or --classes <json-file>\n");
          return 2;
        }
        const plan = planRedesign(workspaceRoot, { cssTokenUpdates, jsxClassReplacements, files });
        let outFile: string | null = null;
        const outOpt = requireStringOption("out");
        if (outOpt !== undefined) {
          const target = assertNoSymlinkPath(resolve(outOpt), "--out path");
          const targetStat = lstatOrNull(target);
          if (targetStat !== null && (targetStat.isSymbolicLink() || targetStat.isDirectory())) {
            throw new Error(`--out ${JSON.stringify(outOpt)} must not be a symlink or directory`);
          }
          const parent = dirname(target);
          mkdirSync(parent, { recursive: true, mode: 0o700 });
          writeTrustedFile(target, `${JSON.stringify(plan, null, 2)}\n`);
          outFile = target;
        }
        if (asJson) {
          out(`${JSON.stringify({
            planToken: plan.planToken,
            workspaceRoot: plan.workspaceRoot,
            ...(outFile ? { planFile: outFile } : {}),
            fileCount: plan.patches.length,
            files: plan.patches.map(({ file, tier, beforeSha256, afterSha256, summary }) => ({ file, tier, beforeSha256, afterSha256, summary })),
          }, null, 2)}\n`);
        } else {
          out(`Plan token: ${plan.planToken}\n`);
          out(`Files to patch: ${plan.patches.length}${outFile ? ` (written to ${outFile})` : ""}\n`);
          for (const p of plan.patches) out(`  [tier ${p.tier}] ${p.file} — ${p.summary}\n`);
        }
        return 0;
      }

      if (sub === "apply") {
        const planPath = requireStringOption("plan");
        if (planPath === undefined) {
          err("ninerr redesign apply: --plan <plan.json> is required\n");
          return 2;
        }
        const expectedToken = requireStringOption("expected-token");
        if (expectedToken !== undefined && !/^[a-f0-9]{64}$/u.test(expectedToken)) {
          err("ninerr redesign apply: --expected-token must be a 64-character SHA-256 hex digest\n");
          return 2;
        }
        const plan = JSON.parse(readBoundedTextFile(resolve(planPath), "ninerr redesign apply --plan"));
        if (!plan || typeof plan !== "object" || plan.workspaceRoot !== workspaceRoot) {
          err("ninerr redesign apply: plan workspaceRoot does not match the specified workspace folder\n");
          return 2;
        }
        const applied = applyRedesignPlan(plan, { journalDir: defaultJournalDir(), ...(expectedToken !== undefined ? { expectedPlanToken: expectedToken } : {}) });
        if (asJson) {
          out(`${JSON.stringify(applied, null, 2)}\n`);
        } else {
          out(`Applied ${applied.filesApplied.length} file(s) — runId: ${applied.runId}\n`);
          for (const f of applied.filesApplied) out(`  [tier ${f.tier}] ${f.file} — ${f.summary}\n`);
          out(`Rollback journal: ${applied.journalPath}\n`);
        }
        return 0;
      }

      if (sub === "rollback") {
        const runId = requireStringOption("run");
        if (runId === undefined) {
          err("ninerr redesign rollback: --run <runId> is required\n");
          return 2;
        }
        const rolled = rollbackRedesign({
          workspaceRoot,
          journalDir: defaultJournalDir(),
          runId,
          force: flags.force === true,
        });
        if (asJson) {
          out(`${JSON.stringify(rolled, null, 2)}\n`);
        } else {
          out(`Rolled back ${rolled.restoredFiles.length} file(s) from ${rolled.runId}:\n`);
          for (const f of rolled.restoredFiles) out(`  restored ${f}\n`);
        }
        return 0;
      }

      err(`ninerr redesign: unknown subcommand ${JSON.stringify(sub)}\n`);
      return 2;
    }

    const requireFlagValue = (name: string): string | undefined => {
      if (!Object.hasOwn(flags, name)) return undefined;
      const val = flags[name];
      if (typeof val !== "string" || val.trim() === "") {
        throw new Error(`--${name} requires a non-empty value`);
      }
      return val.trim();
    };

    if (command === "init") {
      if (flags.help === true || positionals[0] === "help") {
        out([
          "Ninerr Project Initialization CLI:",
          "  ninerr init [<project-folder>] [--name <title>] [--domain <archetype>] [--theme light|dark|system] [--json]",
        ].join("\n") + "\n");
        return 0;
      }
      const targetArg = positionals[0] ?? ".";
      const validatedTarget = validateDirectoryTarget(targetArg, "project directory");
      const domainOpt = requireFlagValue("domain");
      if (domainOpt !== undefined && !ARCHETYPE_IDS.includes(domainOpt as any)) {
        err(`ninerr init: unknown domain ${JSON.stringify(domainOpt)} (choose ${ARCHETYPE_IDS.join(", ")})\n`);
        return 2;
      }
      const themeOpt = requireFlagValue("theme") ?? "system";
      if (!["light", "dark", "system"].includes(themeOpt)) {
        err("ninerr init: --theme must be light, dark, or system\n");
        return 2;
      }
      const existingRoot = lstatOrNull(validatedTarget);
      if (existingRoot !== null && (existingRoot.isSymbolicLink() || !existingRoot.isDirectory())) {
        throw new Error(`project directory ${JSON.stringify(targetArg)} must be a regular non-symlink directory`);
      }
      const title = sanitizeProjectTitle(requireFlagValue("name"), basename(validatedTarget) || "Ninerr Project");
      const projectId = `proj-${randomUUID().slice(0, 12)}`;
      const documentId = `doc-${randomUUID().slice(0, 12)}`;
      const now = new Date().toISOString();
      let seededDirection: string | undefined;
      let doc: any;
      if (domainOpt !== undefined) {
        const seeded = buildDomainSeededDocument({
          title,
          domain: domainOpt,
          themePreference: themeOpt as "light" | "dark" | "system",
          documentId,
        });
        doc = seeded.doc;
        seededDirection = seeded.direction;
      } else {
        doc = createDocument({
          id: documentId,
          name: title,
          nodes: [{ id: "frame-root", type: "frame", props: { name: title, tag: "main", style: { width: "1280px", "min-height": "720px", background: "#ffffff" } } }],
        });
      }
      const targetDir = ensureRealDirectory(validatedTarget, "project directory");
      createProject(targetDir, { projectId, document: doc, createdAt: now });
      if (asJson) {
        out(`${JSON.stringify({
          projectDir: targetDir,
          projectId,
          documentId,
          title,
          ...(domainOpt !== undefined ? { domain: domainOpt, direction: seededDirection } : {}),
          createdAt: now,
        }, null, 2)}\n`);
      } else {
        out(`Initialized Ninerr project "${title}" in ${targetDir}${seededDirection ? ` (domain=${domainOpt}, direction=${seededDirection})` : ""}\n`);
      }
      return 0;
    }

    if (command === "quickstart") {
      if (flags.help === true || positionals[0] === "help") {
        out([
          "Ninerr Quickstart CLI (<60s from install to inspected design + multi-framework code):",
          "  ninerr quickstart [<project-folder>] [--domain <archetype>] [--name <title>] [--format <html|jsx|tsx|tailwind|vue|svelte|astro>] [--theme light|dark|system] [--json]",
        ].join("\n") + "\n");
        return 0;
      }
      const t0 = performance.now();
      const targetArg = positionals[0] ?? "ninerr-quickstart";
      const validatedTarget = validateDirectoryTarget(targetArg, "quickstart project directory");
      const domain = requireFlagValue("domain") ?? "enterprise-saas";
      if (!ARCHETYPE_IDS.includes(domain as any)) {
        err(`ninerr quickstart: unknown domain ${JSON.stringify(domain)} (choose ${ARCHETYPE_IDS.join(", ")})\n`);
        return 2;
      }
      const themeOpt = requireFlagValue("theme") ?? "system";
      if (!["light", "dark", "system"].includes(themeOpt)) {
        err("ninerr quickstart: --theme must be light, dark, or system\n");
        return 2;
      }
      const format = requireFlagValue("format") ?? "tsx";
      const QUICKSTART_FORMATS = ["html", "jsx", "tsx", "tailwind", "vue", "svelte", "astro"];
      if (!QUICKSTART_FORMATS.includes(format)) {
        err(`ninerr quickstart: unsupported --format ${JSON.stringify(format)} (use ${QUICKSTART_FORMATS.join(", ")})\n`);
        return 2;
      }
      const extByFormat: Record<string, string> = {
        html: "html",
        jsx: "jsx",
        tsx: "tsx",
        tailwind: "tsx",
        vue: "vue",
        svelte: "svelte",
        astro: "astro",
      };
      const existingRoot = lstatOrNull(validatedTarget);
      if (existingRoot !== null) {
        if (existingRoot.isSymbolicLink() || !existingRoot.isDirectory()) {
          throw new Error(`quickstart project directory ${JSON.stringify(targetArg)} must be a regular non-symlink directory`);
        }
        const existingProject =
          lstatOrNull(join(validatedTarget, "project.json")) !== null ||
          lstatOrNull(join(validatedTarget, ".ninerr")) !== null ||
          lstatOrNull(join(validatedTarget, LEGACY_PROJECT_DIRECTORY)) !== null;
        if (existingProject) {
          err(`ninerr quickstart: ${validatedTarget} already contains a project (choose a fresh folder)\n`);
          return 2;
        }
        const existingExports = lstatOrNull(join(validatedTarget, "exports"));
        if (existingExports !== null) {
          if (existingExports.isSymbolicLink() || !existingExports.isDirectory()) {
            throw new Error("quickstart exports directory must be a regular non-symlink directory");
          }
          const preHtmlConflict = checkLeafFileWritable(join(validatedTarget, "exports", "preview.html"), "preview.html", false, "ninerr quickstart", "export");
          if (preHtmlConflict !== null) {
            err(preHtmlConflict);
            return 2;
          }
          if (format !== "html") {
            const codeName = `QuickstartView.${extByFormat[format]}`;
            const preCodeConflict = checkLeafFileWritable(join(validatedTarget, "exports", codeName), codeName, false, "ninerr quickstart", "export");
            if (preCodeConflict !== null) {
              err(preCodeConflict);
              return 2;
            }
          }
        }
      }
      const title = sanitizeProjectTitle(
        requireFlagValue("name"),
        `${DOMAIN_ARCHETYPES[domain as keyof typeof DOMAIN_ARCHETYPES]?.title ?? "Ninerr"} Workspace`,
      );
      const projectId = `proj-${randomUUID().slice(0, 12)}`;
      const documentId = `doc-${randomUUID().slice(0, 12)}`;
      const now = new Date().toISOString();
      const seeded = buildDomainSeededDocument({
        title,
        domain,
        themePreference: themeOpt as "light" | "dark" | "system",
        documentId,
      });
      let doc = seeded.doc;
      for (let i = 0; i < 3; i += 1) {
        const compId = (["navbar", "hero-section", "feature-grid"] as const)[i];
        const built = buildComponentOperations(compId, {
          parentId: "frame-root",
          insertIndex: doc.nodes["frame-root"].children.length,
          idPrefix: `qs${i}`,
        });
        doc = applyTransaction(doc, {
          id: `cli-qs-cmp-${i}`,
          actor: "ninerr-cli",
          operations: built.operations,
        }).document;
      }
      const taste = evaluateTaste(doc, { rootId: "frame-root" });
      const sysAudit = auditDesignSystem(doc);
      const htmlOut = formatDocumentExport(doc, "frame-root", "html");
      const codeOut = format === "html" ? htmlOut : formatDocumentExport(doc, "frame-root", format);

      const targetDir = ensureRealDirectory(validatedTarget, "quickstart project directory");
      createProject(targetDir, { projectId, document: doc, createdAt: now });
      const exportsDir = ensureRealDirectory(join(targetDir, "exports"), "quickstart exports directory");
      const htmlPath = assertNoSymlinkPath(join(exportsDir, "preview.html"), "quickstart html export");
      const htmlConflict = checkLeafFileWritable(htmlPath, htmlPath, false, "ninerr quickstart", "export");
      if (htmlConflict !== null) {
        err(htmlConflict);
        return 2;
      }
      const codePath = format === "html"
        ? htmlPath
        : assertNoSymlinkPath(join(exportsDir, `QuickstartView.${extByFormat[format]}`), "quickstart code export");
      if (format !== "html") {
        const codeConflict = checkLeafFileWritable(codePath, codePath, false, "ninerr quickstart", "export");
        if (codeConflict !== null) {
          err(codeConflict);
          return 2;
        }
      }
      writeTrustedFile(htmlPath, htmlOut.text);
      if (format !== "html") {
        writeTrustedFile(codePath, codeOut.text);
      }

      const durationMs = Math.round((performance.now() - t0) * 10) / 10;
      const payload = {
        projectDir: targetDir,
        projectId,
        documentId,
        title,
        domain,
        direction: seeded.direction,
        format,
        durationMs,
        within60s: durationMs < 60_000,
        exports: {
          html: htmlPath,
          code: codePath,
        },
        summary: {
          nodes: Object.keys(doc.nodes).length,
          tokens: seeded.tokenCount,
          tasteFindings: taste.findings.length,
          systemErrors: sysAudit.summary.errors,
          systemWarnings: sysAudit.summary.warnings,
        },
        createdAt: now,
      };
      if (asJson) {
        out(`${JSON.stringify(payload, null, 2)}\n`);
      } else {
        out(`Ninerr Quickstart complete in ${durationMs}ms (domain=${domain}, direction="${seeded.direction}")\n`);
        out(`  Project: ${targetDir} (${payload.summary.nodes} nodes, ${payload.summary.tokens} tokens)\n`);
        out(`  Preview: ${htmlPath}\n`);
        if (format !== "html") out(`  Code:    ${codePath} (${format})\n`);
        out(`  Checks:  system errors=${payload.summary.systemErrors}, warnings=${payload.summary.systemWarnings}, taste notes=${payload.summary.tasteFindings}\n`);
      }
      return 0;
    }

    if (command === "connect") {
      const target = positionals[0];
      const CLASSIC_CLIENTS = ["codex", "claude", "opencode", "cursor", "gemini"] as const;
      const EXTENDED_CLIENTS = ["antigravity", "zain", "sdk"] as const;
      const CLIENTS = [...CLASSIC_CLIENTS, ...EXTENDED_CLIENTS, "all"] as const;
      if (!target || target === "help" || flags.help === true) {
        out([
          "Ninerr Connect CLI (universal MCP client config, SDK snippet & skill pack installer):",
          `  ninerr connect <${CLIENTS.join("|")}> [--projects <folder>] [--workspace <folder>] [--install-skills <dir>] [--write-config <file>] [--replace] [--json]`,
        ].join("\n") + "\n");
        return 0;
      }
      if (!CLIENTS.includes(target as any)) {
        err(`ninerr connect: unknown client ${JSON.stringify(target)} (choose ${CLIENTS.join(", ")})\n`);
        return 2;
      }
      const projectsOpt = requireFlagValue("projects");
      if (projectsOpt !== undefined && /[\u0000-\u001f\u007f-\u009f]/u.test(projectsOpt)) {
        throw new Error(`--projects ${JSON.stringify(projectsOpt)} contains control characters`);
      }
      const { path: projectsRoot } = resolveProjectsFolder(projectsOpt);
      if (/[\u0000-\u001f\u007f-\u009f]/u.test(projectsRoot)) {
        throw new Error(`resolved --projects path ${JSON.stringify(projectsRoot)} contains control characters`);
      }
      const workspaceOpt = requireFlagValue("workspace");
      if (workspaceOpt !== undefined && /[\u0000-\u001f\u007f-\u009f]/u.test(workspaceOpt)) {
        throw new Error(`--workspace ${JSON.stringify(workspaceOpt)} contains control characters`);
      }
      const workspaceRoot = workspaceOpt !== undefined ? assertWorkspaceRoot(workspaceOpt, projectsRoot) : undefined;
      if (workspaceRoot !== undefined && /[\u0000-\u001f\u007f-\u009f]/u.test(workspaceRoot)) {
        throw new Error(`resolved --workspace path ${JSON.stringify(workspaceRoot)} contains control characters`);
      }
      const nodeBin = process.execPath;
      const ninerrBin = options.binPath ? resolve(options.binPath) : realpathSync(process.argv[1]);
      const mcpArgs = [ninerrBin, "mcp", "--projects", projectsRoot, ...(workspaceRoot ? ["--workspace", workspaceRoot] : [])];

      const stdioEntry = { command: nodeBin, args: mcpArgs };
      const configs: Record<string, { fileHint: string; format: "toml" | "json" | "esm"; snippet: string }> = {
        codex: {
          fileHint: "~/.codex/config.toml",
          format: "toml",
          snippet: `[mcp_servers.ninerr]\ncommand = ${tomlQuote(nodeBin)}\nargs = [${mcpArgs.map(tomlQuote).join(", ")}]\nstartup_timeout_sec = 20\ntool_timeout_sec = 150\n`,
        },
        claude: {
          fileHint: ".mcp.json (or claude mcp add-json ninerr ...)",
          format: "json",
          snippet: `${JSON.stringify({ mcpServers: { ninerr: stdioEntry } }, null, 2)}\n`,
        },
        opencode: {
          fileHint: "opencode.json",
          format: "json",
          snippet: `${JSON.stringify({ mcp: { ninerr: { type: "local", command: [nodeBin, ...mcpArgs], enabled: true } } }, null, 2)}\n`,
        },
        cursor: {
          fileHint: ".cursor/mcp.json",
          format: "json",
          snippet: `${JSON.stringify({ mcpServers: { ninerr: stdioEntry } }, null, 2)}\n`,
        },
        gemini: {
          fileHint: "~/.gemini/settings.json",
          format: "json",
          snippet: `${JSON.stringify({ mcpServers: { ninerr: { ...stdioEntry, trust: false } } }, null, 2)}\n`,
        },
        antigravity: {
          fileHint: "~/.gemini/config/mcp_config.json",
          format: "json",
          snippet: `${JSON.stringify({ mcpServers: { ninerr: stdioEntry } }, null, 2)}\n`,
        },
        zain: {
          fileHint: ".mcp.json (Zain workbench workspace MCP & .agents/skills)",
          format: "json",
          snippet: `${JSON.stringify({ mcpServers: { ninerr: stdioEntry } }, null, 2)}\n`,
        },
        sdk: {
          fileHint: "Node.js ESM (`ninerr` or `ninerr/sdk`)",
          format: "esm",
          snippet: [
            'import { createDocument, exportHtml, planDesignDirections } from "ninerr/sdk";',
            'const plan = planDesignDirections({ domain: "enterprise-saas", productName: "Workspace" });',
            "// See docs/SDK.md for full zero-egress offline API.",
            "",
          ].join("\n"),
        },
      };

      const writeConfigOpt = requireFlagValue("write-config");
      let writtenConfigPath: string | null = null;
      if (writeConfigOpt !== undefined) {
        if (target === "all" || target === "sdk") {
          err("ninerr connect: --write-config requires a single concrete MCP client (not 'all' or 'sdk')\n");
          return 2;
        }
        const validatedTarget = validateOutputFileTarget(writeConfigOpt, "--write-config");
        const realParent = ensureRealDirectory(dirname(validatedTarget), "--write-config parent directory");
        const finalConfigPath = join(realParent, basename(validatedTarget));
        let nextText: string;
        const leafStat = lstatOrNull(finalConfigPath);
        if (leafStat !== null && (leafStat.isSymbolicLink() || !leafStat.isFile())) {
          throw new Error(`--write-config ${JSON.stringify(writeConfigOpt)} must be a regular non-symlink file`);
        }
        const existingText = leafStat !== null ? readBoundedTextFile(finalConfigPath, "ninerr connect") : null;
        if (configs[target].format === "toml") {
          const patched = patchCodexTomlConfig(existingText, configs[target].snippet, finalConfigPath, flags.replace === true);
          if (typeof patched !== "string") {
            err(patched.conflict);
            return 2;
          }
          nextText = patched;
        } else {
          const jsonBody = existingText !== null ? existingText.replace(/^\uFEFF/u, "") : "";
          const parsedExisting = jsonBody.trim() !== ""
            ? assertSafeJsonObject(JSON.parse(jsonBody), `existing config ${finalConfigPath}`)
            : {};
          const rootKey = target === "opencode" ? "mcp" : "mcpServers";
          const currentGroup = parsedExisting[rootKey] !== undefined
            ? assertSafeJsonObject(parsedExisting[rootKey], `${finalConfigPath}.${rootKey}`)
            : {};
          if (Object.hasOwn(currentGroup, "ninerr") && flags.replace !== true) {
            err(`ninerr connect: ${finalConfigPath} already defines ${rootKey}.ninerr (pass --replace to overwrite)\n`);
            return 2;
          }
          const entryValue = target === "opencode"
            ? { type: "local", command: [nodeBin, ...mcpArgs], enabled: true }
            : target === "gemini"
              ? { ...stdioEntry, trust: false }
              : stdioEntry;
          const merged = {
            ...parsedExisting,
            [rootKey]: { ...currentGroup, ninerr: entryValue },
          };
          nextText = `${JSON.stringify(merged, null, 2)}\n`;
        }
        const postConflict = checkLeafFileWritable(
          finalConfigPath,
          writeConfigOpt,
          existingText !== null || flags.replace === true,
          "ninerr connect",
          "--write-config",
        );
        if (postConflict !== null) {
          err(postConflict);
          return 2;
        }
        writeTrustedFile(finalConfigPath, nextText);
        writtenConfigPath = finalConfigPath;
      }

      const selectedClassic = target === "all" ? [...CLASSIC_CLIENTS] : CLASSIC_CLIENTS.includes(target as any) ? [target] : [];
      const selectedExtended = target === "all" ? [...EXTENDED_CLIENTS] : EXTENDED_CLIENTS.includes(target as any) ? [target] : [];
      const installedSkills: string[] = [];
      const installSkillsDir = requireFlagValue("install-skills");
      if (installSkillsDir !== undefined) {
        const skillsRoot = ensureRealDirectory(resolve(installSkillsDir), "--install-skills directory");
        for (const skill of listSkills()) {
          if (!/^[a-z0-9][a-z0-9-]{0,63}$/u.test(skill.id)) continue;
          const skillDir = ensureRealDirectory(join(skillsRoot, skill.id), `skill directory ${skill.id}`);
          const skillPath = assertNoSymlinkPath(join(skillDir, "SKILL.md"), `skill file ${skill.id}`);
          const skillStat = lstatOrNull(skillPath);
          if (skillStat !== null && (skillStat.isSymbolicLink() || !skillStat.isFile())) {
            throw new Error(`refusing to overwrite symlink or non-regular file ${skillPath}`);
          }
          writeTrustedFile(skillPath, renderSkillMarkdown(skill.id));
          installedSkills.push(skillPath);
        }
      }

      if (asJson) {
        const clientsPayload = target === "all"
          ? Object.fromEntries(selectedClassic.map((name) => [name, configs[name]]))
          : Object.fromEntries([target].map((name) => [name, configs[name]]));
        out(`${JSON.stringify({
          projectsRoot,
          ...(workspaceRoot ? { workspaceRoot } : {}),
          command: nodeBin,
          args: mcpArgs,
          clients: clientsPayload,
          ...(target === "all" ? { extendedClients: Object.fromEntries(selectedExtended.map((name) => [name, configs[name]])) } : {}),
          ...(writtenConfigPath !== null ? { writtenConfigPath } : {}),
          ...(installSkillsDir !== undefined ? { installedSkillsCount: installedSkills.length, installedSkills } : {}),
        }, null, 2)}\n`);
      } else {
        for (const name of (target === "all" ? [...CLASSIC_CLIENTS, ...EXTENDED_CLIENTS] : [target])) {
          out(`=== ${name} (${configs[name].fileHint}) ===\n${configs[name].snippet}\n`);
        }
        if (writtenConfigPath !== null) {
          out(`Wrote Ninerr MCP config to ${writtenConfigPath}\n`);
        }
        if (installSkillsDir !== undefined) {
          out(`Installed ${installedSkills.length} official Ninerr skills into ${resolve(installSkillsDir)}\n`);
        }
      }
      return 0;
    }

    if (command === "export") {
      if (flags.help === true || !positionals[0] || positionals[0] === "help") {
        out([
          "Ninerr Export CLI:",
          "  ninerr export <project-folder> --format <html|jsx|tsx|tailwind|vue|svelte|astro|tokens-css|tokens-json> [--node <id>] [--out <file>] [--replace] [--json]",
        ].join("\n") + "\n");
        return 0;
      }
      const format = requireFlagValue("format") ?? "html";
      const VALID_EXPORT_FORMATS = ["html", "jsx", "tsx", "tailwind", "vue", "svelte", "astro", "tokens-css", "tokens-json"];
      if (!VALID_EXPORT_FORMATS.includes(format)) {
        err(`ninerr export: unsupported --format ${JSON.stringify(format)} (use ${VALID_EXPORT_FORMATS.join(", ")})\n`);
        return 2;
      }
      const projectDir = resolve(positionals[0]);
      const opened = openProject(projectDir, { owner: "ninerr-cli", at: new Date().toISOString() });
      try {
        const doc = opened.document as any;
        let text: string;
        let componentName: string;
        let layers: number;
        if (format === "tokens-css" || format === "tokens-json") {
          text = format === "tokens-css" ? `${compileTokens(doc).trimEnd()}\n` : exportDtcgTokens(doc);
          if (text.trim() === "") {
            err("ninerr export: project has no design tokens to export\n");
            return 2;
          }
          componentName = "tokens";
          layers = Object.values(doc.nodes).filter((n: any) => n?.type === "design-system").length;
        } else {
          const explicitNode = requireFlagValue("node");
          const targetId = explicitNode ?? (doc.rootIds ?? []).find((id: string) => doc.nodes[id]?.type !== "design-system");
          if (!targetId || !Object.hasOwn(doc.nodes, targetId)) {
            err("ninerr export: no exportable root layer found in project\n");
            return 2;
          }
          ({ text, componentName, layers } = formatDocumentExport(doc, targetId, format));
        }

        const outOpt = requireFlagValue("out");
        if (outOpt !== undefined) {
          const target = validateOutputFileTarget(outOpt, "--out");
          const preConflict = checkLeafFileWritable(target, outOpt, flags.replace === true, "ninerr export");
          if (preConflict !== null) {
            err(preConflict);
            return 2;
          }
          const realParent = ensureRealDirectory(dirname(target), "--out parent directory");
          const finalOut = join(realParent, basename(target));
          const postConflict = checkLeafFileWritable(finalOut, outOpt, flags.replace === true, "ninerr export");
          if (postConflict !== null) {
            err(postConflict);
            return 2;
          }
          writeTrustedFile(finalOut, text);
          if (asJson) {
            out(`${JSON.stringify({ path: finalOut, format, componentName, layers, bytes: Buffer.byteLength(text, "utf8") }, null, 2)}\n`);
          } else {
            out(`Exported ${format} (${Buffer.byteLength(text, "utf8")} bytes) to ${finalOut}\n`);
          }
          return 0;
        }
        if (asJson) {
          out(`${JSON.stringify({ format, componentName, layers, bytes: Buffer.byteLength(text, "utf8"), code: text }, null, 2)}\n`);
        } else {
          out(text);
        }
        return 0;
      } finally {
        opened.close();
      }
    }

    if (command === "research") {
      const sub = positionals[0];
      if (!sub || sub === "help" || flags.help === true) {
        out([
          "Ninerr Research CLI (offline-first rights-aware reference packs):",
          "  ninerr research list <dir> [--json]",
          "  ninerr research extract [--html <file>] [--css <file>] [--json]",
          "  ninerr research create <dir> --name <pack.json> --title <title> [--html <file>] [--css <file>] [--tags <a,b>] [--replace] [--json]",
          "  ninerr research capture <https-url> --allow-network --out-dir <dir> --name <pack.json> [--title <title>] [--tags <a,b>] [--replace] [--json]",
        ].join("\n") + "\n");
        return 0;
      }

      if (sub === "list") {
        const dirArg = positionals[1];
        if (!dirArg) {
          err("ninerr research list: directory path is required\n");
          return 2;
        }
        const packs = listLocalReferencePacks(resolve(dirArg));
        if (asJson) out(`${JSON.stringify({ directory: resolve(dirArg), packs }, null, 2)}\n`);
        else {
          if (packs.length === 0) out("No local reference packs found.\n");
          for (const p of packs) out(`${p}\n`);
        }
        return 0;
      }

      if (sub === "extract") {
        const htmlPath = requireFlagValue("html");
        const cssPath = requireFlagValue("css");
        if (htmlPath === undefined && cssPath === undefined) {
          err("ninerr research extract: provide --html <file> and/or --css <file>\n");
          return 2;
        }
        const html = htmlPath !== undefined ? readBoundedTextFile(resolve(htmlPath), "ninerr research extract --html") : "";
        const css = cssPath !== undefined ? readBoundedTextFile(resolve(cssPath), "ninerr research extract --css") : "";
        const patterns = extractPatternsFromSource({ html, css });
        if (asJson) {
          out(`${JSON.stringify(patterns, null, 2)}\n`);
        } else {
          out(`Policy: ${patterns.rightsPolicy}\n`);
          out(`Colors: ${patterns.colors.slice(0, 8).map((c) => c.value).join(", ") || "none"}\n`);
          out(`Custom properties: ${patterns.customProperties.count}\n`);
          out(`Layout: grid=${patterns.layout.usesGrid}, flex=${patterns.layout.usesFlex}, media=${patterns.layout.mediaQueries}\n`);
        }
        return 0;
      }

      if (sub === "create") {
        const dirArg = positionals[1];
        const fileName = requireFlagValue("name");
        const title = requireFlagValue("title");
        if (!dirArg || fileName === undefined || title === undefined) {
          err("ninerr research create: <dir>, --name <pack.json>, and --title <title> are required\n");
          return 2;
        }
        const htmlPath = requireFlagValue("html");
        const cssPath = requireFlagValue("css");
        const html = htmlPath !== undefined ? readBoundedTextFile(resolve(htmlPath), "ninerr research create --html") : "";
        const css = cssPath !== undefined ? readBoundedTextFile(resolve(cssPath), "ninerr research create --css") : "";
        const patterns = html !== "" || css !== "" ? extractPatternsFromSource({ html, css }) : undefined;
        const tagsOpt = requireFlagValue("tags");
        const tags = tagsOpt !== undefined ? tagsOpt.split(",").map((t) => t.trim()).filter(Boolean) : ["local", "observed"];
        const { pack } = createLocalReferencePack({
          packId: fileName.replace(/\.json$/u, ""),
          entries: [{ kind: "pattern", title, tags, confidence: "observed", ...(patterns ? { patterns } : {}) }],
        });
        const written = writeLocalReferencePack({ directory: resolve(dirArg), fileName, pack, replace: flags.replace === true });
        if (asJson) {
          out(`${JSON.stringify({ ...written, rightsPolicy: "observed-inspiration-only", ...(patterns ? { patterns } : {}) }, null, 2)}\n`);
        } else {
          out(`Created observed-inspiration-only reference pack ${written.path} (${written.objects} entry, digest ${written.packDigest.slice(0, 12)})\n`);
        }
        return 0;
      }

      if (sub === "capture") {
        const urlArg = positionals[1];
        const outDir = requireFlagValue("out-dir");
        const fileName = requireFlagValue("name");
        if (!urlArg || outDir === undefined || fileName === undefined) {
          err("ninerr research capture: <https-url>, --out-dir <dir>, and --name <pack.json> are required\n");
          return 2;
        }
        // Validate pack filename, directory symlink safety, and overwrite policy BEFORE making any network call.
        const validName = validatePackFileName(fileName);
        const safeOutDir = assertNoSymlinkPath(resolve(outDir), "--out-dir directory");
        const dirStat = lstatOrNull(safeOutDir);
        if (dirStat !== null) {
          if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) {
            throw new Error("--out-dir must be a regular non-symlink directory");
          }
          const target = join(safeOutDir, validName);
          const fileStat = lstatOrNull(target);
          if (fileStat !== null && (fileStat.isSymbolicLink() || !fileStat.isFile())) {
            throw new Error(`refusing to overwrite symlink or non-regular file ${validName}`);
          }
          const collision = readdirSync(safeOutDir).some((entry) => entry.toLowerCase() === validName.toLowerCase());
          if ((fileStat !== null || collision) && flags.replace !== true) {
            err(`ninerr research capture: ${validName} already exists in ${safeOutDir} (pass --replace to overwrite)\n`);
            return 2;
          }
        }
        const title = requireFlagValue("title");
        const tagsOpt = requireFlagValue("tags");
        const tags = tagsOpt !== undefined ? tagsOpt.split(",").map((t) => t.trim()).filter(Boolean) : ["captured", "web"];
        const captured = await captureUrlReferenceMetrics({
          url: urlArg,
          allowNetwork: flags["allow-network"] === true,
          ...(title ? { title } : {}),
          tags,
        });
        const written = writeLocalReferencePack({ directory: safeOutDir, fileName: validName, pack: captured.pack, replace: flags.replace === true });
        if (asJson) {
          out(`${JSON.stringify({ ...written, sourceUri: captured.sourceUri, rightsPolicy: "observed-inspiration-only", patterns: captured.patterns }, null, 2)}\n`);
        } else {
          out(`Captured public design metrics from ${captured.sourceUri} -> ${written.path} (observed-inspiration-only)\n`);
        }
        return 0;
      }

      err(`ninerr research: unknown subcommand ${JSON.stringify(sub)}\n`);
      return 2;
    }

    if (command === "benchmark") {
      const sub = positionals[0] ?? "run";
      if (sub === "help" || flags.help === true) {
        out([
          "Ninerr Benchmark CLI (14 categories, 9-dimension weighted rubric, zero egress):",
          "  ninerr benchmark list [--json]",
          "  ninerr benchmark run [--category <id1,id2>] [--vision] [--out <file.json>] [--replace] [--json]",
        ].join("\n") + "\n");
        return 0;
      }

      if (sub === "list") {
        if (positionals.length > 1) {
          err(`ninerr benchmark list: unexpected positional argument ${JSON.stringify(positionals[1])}\n`);
          return 2;
        }
        if (asJson) {
          out(`${JSON.stringify({ categories: BENCHMARK_CATEGORIES, rubric: BENCHMARK_RUBRIC }, null, 2)}\n`);
        } else {
          out(`Categories (${BENCHMARK_CATEGORIES.length}):\n`);
          for (const c of BENCHMARK_CATEGORIES) out(`  ${c.id.padEnd(24)} ${c.title} [${c.domain}]\n`);
          out(`\nRubric (${BENCHMARK_RUBRIC.length} dimensions, 65% automated + 35% blinded human):\n`);
          for (const r of BENCHMARK_RUBRIC) out(`  ${r.id.padEnd(24)} ${String(r.weight).padStart(2)}%  ${r.automated ? "automated" : "human-blinded"}\n`);
        }
        return 0;
      }

      if (sub === "run") {
        if (positionals.length > 1) {
          err(`ninerr benchmark run: unexpected positional argument ${JSON.stringify(positionals[1])} (use --category <id>)\n`);
          return 2;
        }
        const catOpt = requireFlagValue("category");
        let categories: string[] | undefined;
        if (catOpt !== undefined) {
          categories = catOpt.split(",").map((s) => s.trim()).filter(Boolean);
          if (categories.length === 0) {
            err("ninerr benchmark: --category must list at least one category id\n");
            return 2;
          }
        }
        const outOpt = requireFlagValue("out");
        let targetOut: string | null = null;
        if (outOpt !== undefined) {
          targetOut = validateOutputFileTarget(outOpt, "--out");
          const preConflict = checkLeafFileWritable(targetOut, outOpt, flags.replace === true, "ninerr benchmark");
          if (preConflict !== null) {
            err(preConflict);
            return 2;
          }
        }
        const report = await runBenchmarkSuite({ categories, includeVision: flags.vision === true });
        if (targetOut !== null && outOpt !== undefined) {
          const realParent = ensureRealDirectory(dirname(targetOut), "--out parent directory");
          targetOut = join(realParent, basename(targetOut));
          // Re-verify leaf symlink/file/overwrite guard right before writing to close TOCTOU window.
          const postConflict = checkLeafFileWritable(targetOut, outOpt, flags.replace === true, "ninerr benchmark");
          if (postConflict !== null) {
            err(postConflict);
            return 2;
          }
          writeTrustedFile(targetOut, `${JSON.stringify(report, null, 2)}\n`);
        }
        if (report.visionNote && !asJson) {
          err(`ninerr benchmark: ${report.visionNote}\n`);
        }
        if (asJson) {
          out(`${JSON.stringify({ ...report, ...(targetOut ? { reportPath: targetOut } : {}) }, null, 2)}\n`);
        } else {
          out(`Ninerr Benchmark (${report.categoryCount} categories, ${report.totalDurationMs}ms, networkAttempts=${report.networkAttempts}, vision=${report.visionUsed})\n`);
          out(`Automated Mean: ${report.summary.automatedMeanPoints}/${report.summary.automatedMaxPoints} pts (${report.summary.automatedMeanPercent}%) | Human Rubric: ${report.summary.humanRubricStatus} (${report.summary.humanMaxPoints} pts)\n\n`);
          for (const c of report.categories) {
            out(`  ${c.id.padEnd(24)} ${String(c.automated.percent).padStart(5)}% (${c.automated.points}/${c.automated.maxPoints} pts)  ${c.durationMs}ms\n`);
          }
          if (targetOut) out(`\nReport written to ${targetOut}\n`);
        }
        return 0;
      }

      err(`ninerr benchmark: unknown subcommand ${JSON.stringify(sub)}\n`);
      return 2;
    }

    if (command === "workflow") {
      if (flags.help === true || positionals[0] === "help") {
        out([
          "Ninerr 10-Stage Autonomous Product Design Workflow:",
          "  ninerr workflow [<out-dir>] [--name <title>] [--domain <archetype>] [--locale <bcp47>] [--direction <ltr|rtl|auto>] [--theme <light|dark|system>] [--format <html|jsx|tsx|tailwind|vue|svelte|astro>] [--vision] [--json]",
        ].join("\n") + "\n");
        return 0;
      }
      const domain = requireFlagValue("domain") ?? "enterprise-saas";
      const outDirOpt = requireFlagValue("out-dir") ?? positionals[0];
      const validatedOutDir = outDirOpt !== undefined ? validateDirectoryTarget(outDirOpt, "workflow output directory") : undefined;
      const explicitName = requireFlagValue("name");
      const productName = explicitName !== undefined
        ? sanitizeProjectTitle(explicitName, "Ninerr Workspace")
        : undefined;
      const locale = requireFlagValue("locale");
      const direction = requireFlagValue("direction") as "ltr" | "rtl" | "auto" | undefined;
      const themePreference = (requireFlagValue("theme") ?? "system") as "light" | "dark" | "system";
      const format = (requireFlagValue("format") ?? "tsx") as "html" | "jsx" | "tsx" | "tailwind" | "vue" | "svelte" | "astro";
      const audience = requireFlagValue("audience");
      const density = requireFlagValue("density") as "compact" | "balanced" | "spacious" | undefined;

      const result = await runDesignWorkflow({
        ...(productName !== undefined ? { productName } : {}),
        domain,
        ...(audience !== undefined ? { audience } : {}),
        ...(density !== undefined ? { density } : {}),
        themePreference,
        ...(locale !== undefined ? { locale } : {}),
        ...(direction !== undefined ? { direction } : {}),
        format,
        vision: flags.vision === true,
        ...(validatedOutDir !== undefined ? { outDir: validatedOutDir } : {}),
      });

      if (asJson) {
        out(`${JSON.stringify({
          stages: result.stages,
          stageCount: result.stageCount,
          documentId: result.documentId,
          productName: result.productName,
          domain: result.domain,
          rtl: result.rtl,
          direction: result.direction,
          format: result.format,
          durationMs: result.durationMs,
          critiqueSummary: result.critique.summary,
          wcagScope: result.wcagScope,
          persisted: result.persisted,
        }, null, 2)}\n`);
      } else {
        out(`Ninerr 10-Stage Workflow complete in ${result.durationMs}ms (domain=${result.domain}, rtl=${result.rtl}, direction="${result.direction}")\n`);
        out(`  Stages (${result.stageCount}): ${result.stages.map((s) => s.stage).join(" -> ")}\n`);
        out(`  Critique: errors=${result.critique.summary.errors}, warnings=${result.critique.summary.warnings}, defectScore=${result.critique.summary.defectScore}\n`);
        if (result.persisted) {
          out(`  Project: ${result.persisted.projectDir}\n  HTML:    ${result.persisted.htmlPath}\n  Code:    ${result.persisted.codePath}\n  Tokens:  ${result.persisted.dtcgPath}\n`);
        }
      }
      return 0;
    }

    err(`ninerr: unknown command ${JSON.stringify(command)}\n`);
    return 2;
  } catch (error) {
    err(`ninerr ${command}: ${error instanceof Error ? error.message : String(error)}\n`);
    return 2;
  }
}
