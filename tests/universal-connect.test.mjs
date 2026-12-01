import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openProject } from "@ninerr/persistence";
import { runCliCommand } from "../packages/studio-host/src/index.ts";

function withTempDir(run) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "ninerr-univ-connect-")));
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

test("ninerr init --domain seeds a valid design-system brief, dual-mode tokens, and breakpoints", async () => withTempDir(async (dir) => {
  const projDir = join(dir, "seeded-app");
  let out = "";
  let err = "";
  const code = await runCliCommand("init", [projDir, "--name", "Seeded Console", "--domain", "fintech", "--theme", "dark", "--json"], {
    version: "0.1.0",
    stdout: (s) => { out += s; },
    stderr: (s) => { err += s; },
  });
  assert.equal(code, 0, err);
  const parsed = JSON.parse(out);
  assert.equal(parsed.domain, "fintech");
  assert.ok(typeof parsed.direction === "string" && parsed.direction.length > 0);

  const opened = openProject(projDir, { owner: "test-reader", at: new Date().toISOString() });
  try {
    const doc = opened.document;
    assert.ok(doc.nodes["ds-main"], "design-system node seeded");
    assert.equal(doc.nodes["ds-main"].props.brief.domain, "fintech");
    assert.ok(doc.nodes["ds-main"].props.tokens.length >= 15);
    assert.equal(doc.nodes["ds-main"].props.breakpoints.length, 2);
  } finally {
    opened.close();
  }

  // Invalid domain fails cleanly with exit code 2.
  assert.equal(await runCliCommand("init", [join(dir, "bad"), "--domain", "nonexistent-domain"], {
    version: "0.1.0",
    stdout: () => {},
    stderr: () => {},
  }), 2);
}));

test("ninerr quickstart completes under 60s, creates a valid project, exports HTML + code, and guards existing projects", async () => withTempDir(async (dir) => {
  const projDir = join(dir, "qs-app");
  let out = "";
  let err = "";
  const code = await runCliCommand("quickstart", [projDir, "--domain", "healthcare", "--format", "vue", "--name", "Clinical Triage", "--json"], {
    version: "0.1.0",
    stdout: (s) => { out += s; },
    stderr: (s) => { err += s; },
  });
  assert.equal(code, 0, err);
  const res = JSON.parse(out);
  assert.equal(res.within60s, true);
  assert.ok(res.durationMs < 5000, `expected <5s locally, took ${res.durationMs}ms`);
  assert.equal(res.domain, "healthcare");
  assert.equal(res.format, "vue");
  assert.equal(res.summary.systemErrors, 0);
  assert.ok(existsSync(res.exports.html));
  assert.ok(existsSync(res.exports.code));
  assert.match(readFileSync(res.exports.html, "utf8"), /<!doctype html>/u);
  assert.match(readFileSync(res.exports.code, "utf8"), /<template>/u);

  // Refuses overwriting existing project (even if --force is passed).
  let dupErr = "";
  const dupCode = await runCliCommand("quickstart", [projDir], {
    version: "0.1.0",
    stdout: () => {},
    stderr: (s) => { dupErr += s; },
  });
  assert.equal(dupCode, 2);
  assert.match(dupErr, /already contains a project/u);

  const forceCode = await runCliCommand("quickstart", [projDir, "--force"], {
    version: "0.1.0",
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(forceCode, 2);

  // Refuses pre-existing export leaf collision before touching project state.
  const collideDir = join(dir, "collide-app");
  mkdirSync(join(collideDir, "exports"), { recursive: true });
  writeFileSync(join(collideDir, "exports", "preview.html"), "existing");
  assert.equal(await runCliCommand("quickstart", [collideDir, "--format", "tsx"], {
    version: "0.1.0",
    stdout: () => {},
    stderr: () => {},
  }), 2);
  assert.equal(existsSync(join(collideDir, ".ninerr")), false);

  // Cleanly re-opens after quickstart.
  const opened = openProject(projDir, { owner: "verifier", at: new Date().toISOString() });
  opened.close();
}));

test("ninerr connect supports antigravity, zain, sdk, and --write-config safe merge & symlink/conflict guards", async () => withTempDir(async (dir) => {
  const projects = join(dir, "projects");
  mkdirSync(projects, { recursive: true });
  const binPath = join(dir, "ninerr.mjs");

  const run = async (argv) => {
    let out = "";
    let err = "";
    const code = await runCliCommand("connect", argv, {
      version: "0.1.0",
      binPath,
      stdout: (s) => { out += s; },
      stderr: (s) => { err += s; },
    });
    return { code, out, err };
  };

  // Extended targets individually + preserved `all` shape.
  for (const target of ["antigravity", "zain", "sdk"]) {
    const r = await run([target, "--projects", projects, "--json"]);
    assert.equal(r.code, 0, r.err);
    const parsed = JSON.parse(r.out);
    assert.ok(parsed.clients[target], `${target} present`);
  }

  const allRes = await run(["all", "--projects", projects, "--json"]);
  assert.equal(allRes.code, 0, allRes.err);
  const allJson = JSON.parse(allRes.out);
  assert.deepEqual(Object.keys(allJson.clients).sort(), ["claude", "codex", "cursor", "gemini", "opencode"]);
  assert.deepEqual(Object.keys(allJson.extendedClients).sort(), ["antigravity", "sdk", "zain"]);

  // JSON safe merge preserves existing unrelated MCP servers and refuses overwrite without --replace.
  const mcpFile = join(dir, "mcp_config.json");
  writeFileSync(mcpFile, JSON.stringify({ mcpServers: { existingTool: { command: "echo", args: ["ok"] } } }, null, 2));
  const writeJson = await run(["antigravity", "--projects", projects, "--write-config", mcpFile, "--json"]);
  assert.equal(writeJson.code, 0, writeJson.err);
  const merged = JSON.parse(readFileSync(mcpFile, "utf8"));
  assert.deepEqual(merged.mcpServers.existingTool, { command: "echo", args: ["ok"] });
  assert.equal(merged.mcpServers.ninerr.args[1], "mcp");

  // Second write without --replace refuses cleanly.
  const dupWrite = await run(["antigravity", "--projects", projects, "--write-config", mcpFile]);
  assert.equal(dupWrite.code, 2);
  assert.match(dupWrite.err, /already defines/u);

  // --replace updates cleanly.
  const repWrite = await run(["antigravity", "--projects", projects, "--write-config", mcpFile, "--replace", "--json"]);
  assert.equal(repWrite.code, 0, repWrite.err);

  // TOML safe append & conflict guard for codex.
  const codexToml = join(dir, "config.toml");
  writeFileSync(codexToml, 'model = "gpt-5"\n');
  const writeToml = await run(["codex", "--projects", projects, "--write-config", codexToml, "--json"]);
  assert.equal(writeToml.code, 0, writeToml.err);
  const tomlText = readFileSync(codexToml, "utf8");
  assert.match(tomlText, /^model = "gpt-5"/u);
  assert.match(tomlText, /\[mcp_servers\.ninerr\]/u);
  assert.equal((await run(["codex", "--projects", projects, "--write-config", codexToml])).code, 2);
  assert.equal((await run(["codex", "--projects", projects, "--write-config", codexToml, "--replace"])).code, 0);

  // Rejects prototype pollution in existing JSON config.
  const evilJson = join(dir, "evil.json");
  writeFileSync(evilJson, '{"__proto__": {"polluted": true}}');
  assert.equal((await run(["zain", "--projects", projects, "--write-config", evilJson])).code, 2);

  // Rejects `--write-config` for `all` or `sdk`.
  assert.equal((await run(["all", "--write-config", join(dir, "x.json")])).code, 2);
  assert.equal((await run(["sdk", "--write-config", join(dir, "x.json")])).code, 2);

  // Rejects symlink target if OS supports symlinks.
  const realTarget = join(dir, "real.json");
  writeFileSync(realTarget, "{}");
  const symTarget = join(dir, "sym.json");
  let symOk = false;
  try {
    symlinkSync(realTarget, symTarget);
    symOk = true;
  } catch {
    symOk = false;
  }
  if (symOk) {
    const symRes = await run(["cursor", "--projects", projects, "--write-config", symTarget]);
    assert.equal(symRes.code, 2);
    assert.match(symRes.err, /symlink/iu);
  }
}));
