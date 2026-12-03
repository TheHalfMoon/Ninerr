#!/usr/bin/env node
// Permanent Ninerr runtime & release-artifact identity gate.
// Verifies UNAUTHORIZED_DONOR_BRANDING === 0 across:
//   - Built engine package / tarball (manifest, paths, compiled JS/MJS, notices/licenses)
//   - Live CLI output (--version, --help, doctor, quickstart)
//   - Live stdio MCP server (initialize, tools/list across 62 tools, default search_components)
//   - Live SDK exports, 22 skills, 10 archetypes, motion presets, and 48 native components
//   - Generated designs across all 6 export formats (HTML, JSX, Tailwind, Vue, Svelte, Astro)
//   - Desktop (packages/desktop/src) and Studio (packages/studio-web/src) UI sources
//
// Usage:
//   node scripts/identity-audit-artifacts.mjs [--tarball <tgz>] [--engine <dir>]

import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const ROOT = resolve(dirname(SCRIPT_PATH), "..");
const TAR_BIN = process.platform === "win32"
  ? join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe")
  : "tar";
const FORBIDDEN_RE = /\b(?:impeccable|tasteskill|taste[\s_-]?skill|algorithmic[\s_-]?art|superdesign|ui[\s_-]?ux[\s_-]?pro[\s_-]?max|pbakaus|lilac|firstmate|no-mistakes|\bdoop\b|classifier[.-]dev|jev_search|unreal[\s-]?(?:agent|labs)|website-downloader|appllama|design-resources|firecrawl|ui-tars)\b/giu;
const ASTRYX_RE = /\bastryx\b|@astryxdesign\//giu;
const PAPER_RE = /\bpaper(?:\.design|design)\b|paper-snapshot|paper-public/giu;

// Narrow, file-specific allowlists inside built engine node_modules matching reviewed repo rules.
const ENGINE_ASTRYX_ALLOWED = new Set([
  "node_modules/@ninerr/component-sources/src/catalog-records.mjs",
  "node_modules/@ninerr/component-sources/src/catalog.mjs",
  "node_modules/@ninerr/component-sources/src/index.mjs",
  "node_modules/@ninerr/component-sources/src/records.mjs",
  "node_modules/@ninerr/studio-host/src/component-import.js",
  "node_modules/@ninerr/studio-host/src/redesign.js",
]);
const ENGINE_LEGACY_LILAC_LINES = {
  "node_modules/@ninerr/persistence/src/legacy.js": null,
  "node_modules/@ninerr/studio-host/src/legacy.js": null,
  "node_modules/@ninerr/renderer/src/index.mjs": /startsWith\("data-lilac"\)/u,
};
const ENGINE_PROVENANCE_ALLOWED = {
  "node_modules/@ninerr/collaboration/src/provenance.js": new Set(["doop"]),
  "node_modules/@ninerr/import-stack/src/provenance.js": new Set(["website-downloader", "firecrawl"]),
  "node_modules/@ninerr/import-stack/src/connectors.js": new Set(["firecrawl"]),
  "node_modules/@ninerr/agent-runtime/src/operation.js": new Set(["unreal-agent", "unreal agent"]),
};

function filesUnder(dir) {
  const out = [];
  const walk = (curr) => {
    for (const entry of readdirSync(curr).sort()) {
      const full = join(curr, entry);
      if (statSync(full).isDirectory()) walk(full);
      else out.push(full);
    }
  };
  walk(dir);
  return out;
}

function scanText(label, text, { allowTerms = null, allowAstryx = false, allowPaper = false, allowLine = null } = {}) {
  const issues = [];
  const lines = String(text).split(/\r?\n/u);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (allowLine && allowLine.test(line)) continue;
    for (const re of [FORBIDDEN_RE, ...(allowAstryx ? [] : [ASTRYX_RE]), ...(allowPaper ? [] : [PAPER_RE])]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(line)) !== null) {
        const hit = m[0].toLowerCase();
        if (allowTerms && (allowTerms.has(hit) || [...allowTerms].some((t) => hit.includes(t)))) continue;
        issues.push(`${label}:${i + 1}: unauthorized term "${m[0]}"`);
      }
    }
  }
  return issues;
}

async function auditMcpServer(engineDir, projectsDir) {
  const issues = [];
  const child = spawn(process.execPath, [join(engineDir, "bin", "ninerr.mjs"), "mcp", "--projects", projectsDir], {
    stdio: ["pipe", "pipe", "pipe"],
  });
  let buffer = "";
  const pending = new Map();
  let stderr = "";
  child.stderr.on("data", (d) => { stderr += d.toString("utf8"); });
  child.stdout.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    for (;;) {
      const nl = buffer.indexOf("\n");
      if (nl < 0) break;
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch (err) {
        issues.push(`mcp/stdout: invalid JSON-RPC line: ${String(err)}`);
        continue;
      }
      if (msg.id !== undefined && pending.has(msg.id)) {
        const { resolve: res } = pending.get(msg.id);
        pending.delete(msg.id);
        res(msg);
      }
    }
  });
  const request = (id, method, params) => new Promise((res, rej) => {
    const timer = setTimeout(() => rej(new Error(`MCP timeout on ${method}: ${stderr}`)), 15_000);
    pending.set(id, {
      resolve: (msg) => { clearTimeout(timer); res(msg); },
    });
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
  });

  try {
    const init = await request(1, "initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "identity-audit", version: "1.0.0" },
    });
    if (init.result?.serverInfo?.name !== "ninerr") issues.push(`mcp: expected serverInfo.name "ninerr", got ${init.result?.serverInfo?.name}`);
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);

    const list = await request(2, "tools/list", {});
    const tools = list.result?.tools ?? [];
    if (tools.length !== 62) issues.push(`mcp: expected 62 tools, found ${tools.length}`);
    issues.push(...scanText("mcp/tools/list", JSON.stringify(tools, null, 2)));

    const created = await request(3, "tools/call", { name: "create_project", arguments: { name: "audit-project" } });
    if (created.result?.isError) issues.push(`mcp/create_project failed: ${JSON.stringify(created.result)}`);

    const guide = await request(4, "tools/call", { name: "guide", arguments: {} });
    issues.push(...scanText("mcp/guide", JSON.stringify(guide.result ?? {}, null, 2)));

    const search = await request(5, "tools/call", { name: "search_components", arguments: { query: "hero" } });
    const searchPayload = search.result?.structuredContent;
    if (searchPayload?.sources?.[0]?.id !== "ninerr") issues.push(`mcp/search_components: default source is ${searchPayload?.sources?.[0]?.id}, expected "ninerr"`);
    issues.push(...scanText("mcp/search_components(default)", JSON.stringify(searchPayload, null, 2)));

    const catalogSearch = await request(6, "tools/call", { name: "search_components", arguments: { source: "catalog", query: "button" } });
    const catalogPayload = catalogSearch.result?.structuredContent;
    if (catalogPayload?.sources?.[0]?.id !== "catalog") issues.push(`mcp/search_components(catalog): source is ${catalogPayload?.sources?.[0]?.id}, expected "catalog"`);
    if (catalogPayload?.components?.some((c) => !String(c.id).startsWith("catalog:"))) {
      issues.push("mcp/search_components(catalog): component id must use \"catalog:\" prefix");
    }
    issues.push(...scanText("mcp/search_components(catalog)", JSON.stringify(catalogPayload, null, 2), { allowAstryx: true }));
    return { issues, toolCount: tools.length, defaultComponentSource: searchPayload?.sources?.[0]?.id ?? null };
  } finally {
    try { child.stdin.end(); } catch {}
    if (child.exitCode === null && child.signalCode === null) {
      await new Promise((done) => {
        const timer = setTimeout(() => { try { child.kill(); } catch {} done(); }, 2_000);
        child.once("close", () => { clearTimeout(timer); done(); });
        try { child.kill(); } catch {}
      });
    }
  }
}

export async function runArtifactIdentityAudit({ tarball = null, engineDir = null } = {}) {
  const work = mkdtempSync(join(tmpdir(), "ninerr-id-audit-"));
  const unpackWork = tarball ? join(ROOT, "dist", `.audit-unpack-${process.pid}-${Date.now()}`) : null;
  const issues = [];
  let targetEngine = engineDir;
  try {
    if (tarball) {
      const unpackDir = unpackWork;
      mkdirSync(unpackDir, { recursive: true });
      execFileSync(TAR_BIN, ["-xzf", resolve(tarball), "-C", unpackDir], { encoding: "utf8" });
      targetEngine = join(unpackDir, "package");
    } else if (!targetEngine) {
      const builtOut = join(ROOT, "dist", `audit-engine-${process.pid}`);
      execFileSync(process.execPath, [join(ROOT, "scripts", "build-engine.mjs"), "--out", builtOut], { cwd: ROOT, encoding: "utf8" });
      targetEngine = builtOut;
    }

    const cleanupEngine = !tarball && !engineDir;
    try {
      const pkg = JSON.parse(readFileSync(join(targetEngine, "package.json"), "utf8"));
      if (pkg.name !== "@thehalfmoon/ninerr") issues.push(`engine/package.json: expected "@thehalfmoon/ninerr", got "${pkg.name}"`);
      if (pkg.bin?.ninerr !== "bin/ninerr.mjs") issues.push(`engine/package.json: expected bin.ninerr "bin/ninerr.mjs", got "${pkg.bin?.ninerr}"`);
      if (pkg.dependencies?.impeccable !== undefined) issues.push("engine/package.json: must not depend on impeccable");
      for (const dep of Object.keys(pkg.dependencies ?? {})) {
        if (!dep.startsWith("@ninerr/") && /astryx|impeccable|tasteskill|algorithmic|superdesign|lilac/iu.test(dep)) {
          issues.push(`engine/package.json: unauthorized dependency "${dep}"`);
        }
      }
      for (const requiredFile of ["LICENSE", "THIRD_PARTY_NOTICES.md", "SECURITY.md", "README.md", "THIRD_PARTY_LICENSES/META_MIT.txt"]) {
        if (!existsSync(join(targetEngine, requiredFile))) issues.push(`engine: missing required file ${requiredFile}`);
      }

      const engineFiles = filesUnder(targetEngine);
      for (const full of engineFiles) {
        const rel = relative(targetEngine, full).replaceAll("\\", "/");
        if (/(?:astryx|impeccable|taste[-_]?skill|algorithmic[-_]?art|superdesign|lilac)/iu.test(rel)) {
          issues.push(`engine/path: donor-named file shipped at ${rel}`);
        }
        if (!/\.(?:m?js|cjs)$/u.test(rel) && rel !== "package.json" && rel !== "README.md" && rel !== "SECURITY.md") continue;
        const text = readFileSync(full, "utf8");
        const allowAstryx = ENGINE_ASTRYX_ALLOWED.has(rel);
        const allowPaper = rel === "node_modules/@ninerr/collaboration/src/provenance.js" || rel === "node_modules/@ninerr/import-stack/src/provenance.js";
        if (Object.hasOwn(ENGINE_LEGACY_LILAC_LINES, rel)) {
          if (ENGINE_LEGACY_LILAC_LINES[rel] === null) continue;
          issues.push(...scanText(rel, text, { allowAstryx, allowPaper, allowLine: ENGINE_LEGACY_LILAC_LINES[rel] }));
        } else {
          issues.push(...scanText(rel, text, {
            allowAstryx,
            allowPaper,
            allowTerms: ENGINE_PROVENANCE_ALLOWED[rel] ?? null,
          }));
        }
      }

      // Live CLI probes
      const projectsDir = join(work, "projects");
      const versionOut = spawnSync(process.execPath, [join(targetEngine, "bin", "ninerr.mjs"), "--version"], { encoding: "utf8" });
      if (versionOut.status !== 0 || versionOut.stdout.trim() !== pkg.version) {
        issues.push(`cli/--version: status=${versionOut.status} stdout=${versionOut.stdout}`);
      }
      const helpOut = spawnSync(process.execPath, [join(targetEngine, "bin", "ninerr.mjs"), "--help"], { encoding: "utf8" });
      if (helpOut.status !== 0) issues.push(`cli/--help failed: ${helpOut.stderr}`);
      issues.push(...scanText("cli/--help", helpOut.stdout + helpOut.stderr));

      const doctorOut = spawnSync(process.execPath, [join(targetEngine, "bin", "ninerr.mjs"), "doctor", "--projects", projectsDir], { encoding: "utf8" });
      if (doctorOut.status !== 0) issues.push(`cli/doctor failed: ${doctorOut.stdout}${doctorOut.stderr}`);
      issues.push(...scanText("cli/doctor", doctorOut.stdout + doctorOut.stderr));

      const qsDir = join(work, "quickstart-app");
      const qsOut = spawnSync(process.execPath, [join(targetEngine, "bin", "ninerr.mjs"), "quickstart", qsDir, "--domain", "enterprise-saas", "--format", "tsx", "--projects", projectsDir], { encoding: "utf8" });
      if (qsOut.status !== 0) issues.push(`cli/quickstart failed: ${qsOut.stdout}${qsOut.stderr}`);
      issues.push(...scanText("cli/quickstart/stdout", qsOut.stdout + qsOut.stderr));
      if (existsSync(qsDir)) {
        for (const full of filesUnder(qsDir)) {
          issues.push(...scanText(`quickstart/${relative(qsDir, full).replaceAll("\\", "/")}`, readFileSync(full, "utf8")));
        }
      }

      // Live stdio MCP probe (initialize, 62 tools, default search_components)
      const mcpResult = await auditMcpServer(targetEngine, projectsDir);
      issues.push(...mcpResult.issues);

      // Live SDK, 22 skills, 10 archetypes, 48 components, motion presets, and all 6 export formats
      const sdk = await import(pathToFileURL(join(targetEngine, "sdk.mjs")).href);
      issues.push(...scanText("sdk/exports", Object.keys(sdk).sort().join("\n")));
      const skills = sdk.listSkills();
      if (skills.length !== 22) issues.push(`sdk/skills: expected 22 skills, got ${skills.length}`);
      for (const s of skills) {
        issues.push(...scanText(`skill/${s.id}`, sdk.renderSkillMarkdown(s.id)));
      }
      issues.push(...scanText("sdk/archetypes", JSON.stringify(sdk.DOMAIN_ARCHETYPES, null, 2)));
      issues.push(...scanText("sdk/motion", JSON.stringify(sdk.MOTION_PRESETS, null, 2)));
      const components = sdk.searchNinerrComponents();
      if (components.length !== 48) issues.push(`sdk/components: expected 48 components, got ${components.length}`);
      issues.push(...scanText("sdk/components", JSON.stringify(components, null, 2)));

      const doc = sdk.createDocument({
        id: "audit-doc",
        name: "Audit Preview",
        nodes: [
          { id: "hero", type: "frame", parentId: null, children: ["title"], props: { name: "Hero", style: { width: "1200px", padding: "32px" } } },
          { id: "title", type: "text", parentId: "hero", children: [], props: { name: "Title", text: "Ninerr Interface" } },
        ],
      });
      issues.push(...scanText("export/html", sdk.exportHtml(doc, "hero").html));
      issues.push(...scanText("export/jsx", sdk.exportJsx(doc, "hero").code));
      issues.push(...scanText("export/tailwind", sdk.exportTailwind(doc, "hero").code));
      issues.push(...scanText("export/vue", sdk.exportVue(doc, "hero").code));
      issues.push(...scanText("export/svelte", sdk.exportSvelte(doc, "hero").code));
      issues.push(...scanText("export/astro", sdk.exportAstro(doc, "hero").code));

      // Desktop and Studio UI sources
      for (const uiDir of ["packages/desktop/src", "packages/studio-web/src"]) {
        for (const full of filesUnder(join(ROOT, uiDir))) {
          const rel = relative(ROOT, full).replaceAll("\\", "/");
          const allowLine = rel === "packages/desktop/src/resolve.mjs"
            ? /\^@\(\?:ninerr\|lilac\)/u
            : rel === "packages/studio-web/src/app.mjs"
              ? /\^\(\?:ninerr\|lilac\):/u
              : null;
          issues.push(...scanText(rel, readFileSync(full, "utf8"), { allowLine }));
        }
      }

      return {
        schema: "ninerr-identity-artifact-audit/1",
        UNAUTHORIZED_DONOR_BRANDING: issues.length,
        engineFileCount: engineFiles.length,
        thirdPartyDependencies: Object.keys(pkg.dependencies ?? {}).filter((d) => !d.startsWith("@ninerr/")).sort(),
        mcpToolCount: mcpResult.toolCount,
        mcpDefaultComponentSource: mcpResult.defaultComponentSource,
        skillsCount: skills.length,
        issues,
      };
    } finally {
      if (cleanupEngine && targetEngine && existsSync(targetEngine)) rmSync(targetEngine, { recursive: true, force: true, maxRetries: 5 });
      if (unpackWork && existsSync(unpackWork)) rmSync(unpackWork, { recursive: true, force: true, maxRetries: 5 });
    }
  } finally {
    rmSync(work, { recursive: true, force: true, maxRetries: 5 });
  }
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(SCRIPT_PATH)) {
  const args = process.argv.slice(2);
  const flagValue = (flag) => {
    const idx = args.indexOf(flag);
    if (idx < 0) return null;
    const val = args[idx + 1];
    if (!val || val.startsWith("--")) throw new Error(`${flag} requires a path value`);
    return val;
  };
  const report = await runArtifactIdentityAudit({
    tarball: flagValue("--tarball"),
    engineDir: flagValue("--engine"),
  });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (report.UNAUTHORIZED_DONOR_BRANDING !== 0) process.exitCode = 1;
}
