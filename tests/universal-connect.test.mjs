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

  // Invalid domain fails cleanly with exit code 2 and leaves no empty dir.
  const badDir = join(dir, "bad");
  assert.equal(await runCliCommand("init", [badDir, "--domain", "nonexistent-domain"], {
    version: "0.1.0",
    stdout: () => {},
    stderr: () => {},
  }), 2);
  assert.equal(existsSync(badDir), false);

  // Rejects >160-char titles, control/bidi chars, and trailing-dot or reserved names without creating dirs.
  const longDir = join(dir, "long-title");
  assert.equal(await runCliCommand("init", [longDir, "--name", "A".repeat(161)], {
    version: "0.1.0",
    stdout: () => {},
    stderr: () => {},
  }), 2);
  assert.equal(existsSync(longDir), false);

  const bidiDir = join(dir, "bidi-title");
  assert.equal(await runCliCommand("init", [bidiDir, "--name", "Safe\u202EBad"], {
    version: "0.1.0",
    stdout: () => {},
    stderr: () => {},
  }), 2);
  assert.equal(existsSync(bidiDir), false);

  assert.equal(await runCliCommand("init", [join(dir, "con")], {
    version: "0.1.0",
    stdout: () => {},
    stderr: () => {},
  }), 2);
  assert.equal(await runCliCommand("init", [join(dir, "trailing.")], {
    version: "0.1.0",
    stdout: () => {},
    stderr: () => {},
  }), 2);
  assert.equal(existsSync(join(dir, "trailing")), false);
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

  // Refuses invalid domain or >160-char name without creating target dir.
  const badQsDir = join(dir, "bad-qs");
  assert.equal(await runCliCommand("quickstart", [badQsDir, "--domain", "nonexistent-domain"], {
    version: "0.1.0",
    stdout: () => {},
    stderr: () => {},
  }), 2);
  assert.equal(existsSync(badQsDir), false);

  const longQsDir = join(dir, "long-qs");
  assert.equal(await runCliCommand("quickstart", [longQsDir, "--name", "B".repeat(161)], {
    version: "0.1.0",
    stdout: () => {},
    stderr: () => {},
  }), 2);
  assert.equal(existsSync(longQsDir), false);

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

  // Gemini includes explicit trust: false both in JSON output and --write-config.
  const gemOut = await run(["gemini", "--projects", projects, "--json"]);
  assert.equal(gemOut.code, 0, gemOut.err);
  assert.equal(JSON.parse(JSON.parse(gemOut.out).clients.gemini.snippet).mcpServers.ninerr.trust, false);
  const gemFile = join(dir, "gemini.settings.json");
  assert.equal((await run(["gemini", "--projects", projects, "--write-config", gemFile])).code, 0);
  assert.equal(JSON.parse(readFileSync(gemFile, "utf8")).mcpServers.ninerr.trust, false);

  // TOML safe append, multi-section --replace, subtable cleanup, and $& literal safety for codex.
  const codexToml = join(dir, "config.toml");
  writeFileSync(
    codexToml,
    [
      'model = "gpt-5"',
      "",
      "[mcp_servers.ninerr] # stale entry",
      'command = "stale-node"',
      'args = ["stale", "[not-a-header]"]',
      'notes = """',
      "[mcp_servers.other]",
      '"""',
      "tool_timeout_sec = 999",
      "",
      "[mcp_servers.ninerr.env]",
      'FOO = "bar"',
      "",
      "[mcp_servers.other]",
      'command = "keep-me"',
      "",
    ].join("\n"),
  );
  assert.equal((await run(["codex", "--projects", projects, "--write-config", codexToml])).code, 2);
  const dollarProjects = join(dir, "proj$&$$dir");
  mkdirSync(dollarProjects, { recursive: true });
  const repToml = await run(["codex", "--projects", dollarProjects, "--write-config", codexToml, "--replace", "--json"]);
  assert.equal(repToml.code, 0, repToml.err);
  const replacedToml = readFileSync(codexToml, "utf8");
  assert.match(replacedToml, /^model = "gpt-5"/u);
  assert.equal((replacedToml.match(/^\[mcp_servers\.ninerr\]$/gmu) ?? []).length, 1);
  assert.doesNotMatch(replacedToml, /stale-node|tool_timeout_sec = 999|mcp_servers\.ninerr\.env/u);
  assert.match(replacedToml, /\[mcp_servers\.other\]\ncommand = "keep-me"/u);
  assert.ok(replacedToml.includes("proj$&$$dir"), "literal $& preserved without String.replace expansion");

  // Rejects prototype pollution at top-level, nested objects, and arrays in existing JSON config.
  const evilJson = join(dir, "evil.json");
  writeFileSync(evilJson, '{"__proto__": {"polluted": true}}');
  assert.equal((await run(["zain", "--projects", projects, "--write-config", evilJson])).code, 2);
  const nestedEvilJson = join(dir, "nested-evil.json");
  writeFileSync(nestedEvilJson, '{"mcpServers": {"other": {"env": {"__proto__": {"polluted": true}}}}}');
  assert.equal((await run(["zain", "--projects", projects, "--write-config", nestedEvilJson])).code, 2);
  const arrayEvilJson = join(dir, "array-evil.json");
  writeFileSync(arrayEvilJson, '{"rules": [{"constructor": {"prototype": {"bad": 1}}}]}');
  assert.equal((await run(["zain", "--projects", projects, "--write-config", arrayEvilJson])).code, 2);

  // Rejects `--write-config` for `all` or `sdk`.
  assert.equal((await run(["all", "--write-config", join(dir, "x.json")])).code, 2);
  assert.equal((await run(["sdk", "--write-config", join(dir, "x.json")])).code, 2);

  // Rejects symlink target & dangling `.ninerr` symlink if OS supports symlinks.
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

    const danglingQs = join(dir, "dangling-qs");
    mkdirSync(danglingQs, { recursive: true });
    symlinkSync(join(dir, "missing-target"), join(danglingQs, ".ninerr"));
    assert.equal(await runCliCommand("quickstart", [danglingQs], {
      version: "0.1.0",
      stdout: () => {},
      stderr: () => {},
    }), 2);
    assert.equal(existsSync(join(danglingQs, "exports")), false);
  }
}));
