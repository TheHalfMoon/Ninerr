import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { planDesignDirections } from "../packages/design-intelligence/src/index.mjs";
import {
  BLINDED_EVAL_SCHEMA,
  COMPARATIVE_ARMS,
  COMPARATIVE_SCHEMA,
  COMPARATIVE_TASKS,
  createBlindedEvaluationPack,
  runBenchmarkSuite,
  runCliCommand,
  scoreBlindedEvaluationPack,
  scrubCandidateHtml,
  sdk,
  runComparativeEvaluation,
} from "../packages/studio-host/src/index.ts";
import { renderComparativeTaskHtmlArtifacts } from "../packages/studio-host/src/comparative-eval.ts";

function withTempDir(run) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "ninerr-cmp-blind-")));
  return Promise.resolve()
    .then(() => run(dir))
    .finally(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
}

test("RTL Direction C uses distinct Arabic heading font stack with zero duplicate font warnings", () => {
  const planned = planDesignDirections({
    domain: "developer-tools",
    productName: "Al-Mizan CLI",
    locale: "ar-SA",
    direction: "rtl",
  });
  assert.equal(planned.directions.length, 3);
  for (const dir of planned.directions) {
    const heading = dir.tokens.find((t) => t.name === "--font-heading");
    const body = dir.tokens.find((t) => t.name === "--font-body");
    assert.ok(heading && body);
    assert.notEqual(heading.light, body.light, `${dir.id} must have distinct heading vs body Arabic font stacks`);
  }
});

test("COMPARATIVE_TASKS covers all 14 categories and preserves unmeasured human rubrics cleanly", async () => {
  assert.equal(COMPARATIVE_TASKS.length, 14);
  assert.ok(COMPARATIVE_ARMS.armA && COMPARATIVE_ARMS.armB && COMPARATIVE_ARMS.armC);

  const report = await runComparativeEvaluation({ includeVision: false });
  assert.equal(report.schema, COMPARATIVE_SCHEMA);
  assert.equal(report.taskCount, 14);
  assert.equal(report.summary.armA.humanRubricStatus, "unmeasured-pending-human-evaluation");
  assert.equal(report.summary.armB.humanAesthetic, null);
  assert.equal(report.summary.armB.humanUx, null);
  assert.ok(report.summary.armB.meanAutomatedPoints > report.summary.armC.meanAutomatedPoints);
  assert.ok(report.summary.armC.meanAutomatedPoints > report.summary.armA.meanAutomatedPoints);
  assert.ok(report.summary.armB.totalDefects < report.summary.armA.totalDefects);
  assert.equal(report.summary.armB.rtlPassCount, 14);
  assert.equal(report.summary.armB.meanFunctionalPreservation, 100);

  // Baseline benchmark.ts suite remains intact with pending-blinded-human-review.
  const base = await runBenchmarkSuite({ includeVision: false });
  assert.equal(base.summary.humanRubricStatus, "pending-blinded-human-review");
  assert.equal(base.categories[0].humanRubric.dimensions.aesthetic, null);
  assert.equal(base.categories[0].humanRubric.dimensions.ux, null);
});

test("scrubCandidateHtml and blinded evaluation pack conceal origin, enforce >=2 AI reviewers, reject isHuman:true, and verify agreement", async () => withTempDir(async (dir) => {
  const scrubbed = scrubCandidateHtml("<!doctype html><html><head><title>Ninerr Preview</title><!-- armB --></head><body data-ninerr-id='x' class='ninerr-card'>Hi</body></html>");
  assert.equal(/ninerr|armB/iu.test(scrubbed), false);
  assert.match(scrubbed, /data-ui-id/u);
  assert.match(scrubbed, /<title>UI Evaluation Candidate<\/title>/u);

  const outDir = join(dir, "pack");
  const pack = await createBlindedEvaluationPack({
    outDir,
    taskIds: ["saas-dashboard", "arabic-rtl-workspace"],
    seed: 12345,
    includeScreenshots: false,
  });
  assert.equal(pack.schema, BLINDED_EVAL_SCHEMA);
  assert.equal(pack.isHumanJudgment, false);
  assert.equal(pack.humanRubricStatus, "unmeasured-pending-human-evaluation");
  assert.equal(pack.taskCount, 2);
  assert.ok(pack.manifestPath.endsWith("manifest.json"));

  // Blinded HTML renders actual domain components cleanly (and handles all 14 tasks incl. redesign) without self-identifying prose.
  const chatTask = COMPARATIVE_TASKS.find((t) => t.id === "ai-chat-workspace");
  const renderedChat = await renderComparativeTaskHtmlArtifacts(chatTask);
  assert.match(renderedChat.arms.armB, /Prompt composer/u);
  assert.equal(/Baseline view without tokenized scale|Design Consistency 99\.1%|WCAG AA Coverage/iu.test(renderedChat.arms.armA + renderedChat.arms.armB + renderedChat.arms.armC), false);

  const redesignTask = COMPARATIVE_TASKS.find((t) => t.id === "complex-existing-redesign");
  const renderedRedesign = await renderComparativeTaskHtmlArtifacts(redesignTask);
  assert.match(renderedRedesign.arms.armB, /#0f766e/u);
  assert.match(renderedRedesign.arms.armB, /bg-teal-700/u);

  const all14Pack = await createBlindedEvaluationPack({ outDir: join(dir, "all14-pack"), includeScreenshots: false });
  assert.equal(all14Pack.taskCount, 14);

  // Empty/whitespace outDir refuses before path resolution.
  await assert.rejects(
    () => createBlindedEvaluationPack({ outDir: "   ", taskIds: ["saas-dashboard"], includeScreenshots: false }),
    (err) => err?.code === "invalid-outdir",
  );

  // Non-empty outDir refuses overwrite unless replace: true.
  await assert.rejects(
    () => createBlindedEvaluationPack({ outDir, taskIds: ["saas-dashboard"], seed: 12345, includeScreenshots: false }),
    (err) => err?.code === "outdir-not-empty",
  );

  // Public manifest & candidates must never leak arm identifiers, and candidate HTML strips Ninerr strings.
  const manifestRaw = readFileSync(pack.manifestPath, "utf8");
  assert.equal(/\b(?:armA|armB|armC)\b/iu.test(manifestRaw), false);
  const manifest = JSON.parse(manifestRaw);
  assert.equal(manifest.schema, BLINDED_EVAL_SCHEMA);
  for (const t of manifest.tasks) {
    for (const c of t.candidates) {
      const htmlText = readFileSync(join(pack.publicDir, c.htmlFile), "utf8");
      assert.equal(/\b(?:armA|armB|armC)\b|ninerr/iu.test(htmlText), false);
    }
  }

  const key = JSON.parse(readFileSync(pack.keyPath, "utf8"));
  const buildReview = (reviewerId, modelFamily, isHuman, bias = 0) => {
    const evaluations = [];
    for (const t of manifest.tasks) {
      for (const c of t.candidates) {
        const trueArm = key.mapping[t.taskId][c.candidateId];
        const aesthetic = trueArm === "armB" ? 17 - bias : trueArm === "armC" ? 11 : 5;
        const ux = trueArm === "armB" ? 13 : trueArm === "armC" ? 8 : 3;
        evaluations.push({ taskId: t.taskId, candidateId: c.candidateId, aesthetic, ux, rationale: `Calibrated note for ${c.candidateId}` });
      }
    }
    return { reviewerId, modelFamily, isHuman, evaluations };
  };

  const r1 = buildReview("r1", "model-family-a", false, 0);
  const r2 = buildReview("r2", "model-family-b", false, 1);

  assert.throws(
    () => scoreBlindedEvaluationPack({ packPath: pack.manifestPath, keyPath: pack.keyPath, reviews: [r1] }),
    (err) => err?.code === "insufficient-reviewers",
  );
  assert.throws(
    () => scoreBlindedEvaluationPack({ packPath: pack.manifestPath, keyPath: pack.keyPath, reviews: [buildReview("r1", "m", true), r2] }),
    (err) => err?.code === "human-score-prohibited",
  );

  const r1Path = join(dir, "r1.json");
  const r2Path = join(dir, "r2.json");
  const scoredOut = join(dir, "scored.json");
  writeFileSync(r1Path, JSON.stringify(r1));
  writeFileSync(r2Path, JSON.stringify(r2));

  let cliOut = "";
  let cliErr = "";
  const code = await runCliCommand(
    "benchmark",
    ["blind-score", "--pack", pack.manifestPath, "--key", pack.keyPath, "--reviews", `${r1Path},${r2Path}`, "--out", scoredOut, "--json"],
    { version: "0.1.0", stdout: (s) => { cliOut += s; }, stderr: (s) => { cliErr += s; } },
  );
  assert.equal(code, 0, cliErr);
  const scored = JSON.parse(cliOut);
  assert.equal(scored.schema, BLINDED_EVAL_SCHEMA);
  assert.equal(scored.isHumanJudgment, false);
  assert.equal(scored.packDirName, "pack");
  assert.equal(scored.humanJudgments.aesthetic, null);
  assert.equal(scored.humanJudgments.ux, null);
  assert.equal(scored.agreement.pairwiseRankConcordance, 1);
  assert.ok(scored.armSummary.armB.totalMean35 > scored.armSummary.armC.totalMean35);
  assert.ok(scored.armSummary.armC.totalMean35 > scored.armSummary.armA.totalMean35);

  // Tied candidate scores resolve order-independently as "tie" with zero biased wins.
  const tiedReview = (reviewerId) => ({
    reviewerId,
    modelFamily: "tie-check",
    isHuman: false,
    evaluations: manifest.tasks.flatMap((t) =>
      t.candidates.map((c) => ({ taskId: t.taskId, candidateId: c.candidateId, aesthetic: 10, ux: 8, rationale: "Tied score" })),
    ),
  });
  const tiedScored = scoreBlindedEvaluationPack({
    packPath: pack.manifestPath,
    keyPath: pack.keyPath,
    reviews: [tiedReview("t1"), tiedReview("t2")],
  });
  assert.equal(tiedScored.tasks[0].winner, "tie");
  assert.equal(tiedScored.armSummary.armA.wins, 0);
  assert.equal(tiedScored.armSummary.armB.wins, 0);
  assert.equal(tiedScored.armSummary.armC.wins, 0);

  // Replace rejects BEFORE removing public/ if private-unblind-key.json is a non-file directory.
  const badKeyDir = join(dir, "bad-key-pack");
  mkdirSync(join(badKeyDir, "public"), { recursive: true });
  writeFileSync(join(badKeyDir, "public", "keep.txt"), "keep");
  mkdirSync(join(badKeyDir, "private-unblind-key.json"), { recursive: true });
  await assert.rejects(
    () => createBlindedEvaluationPack({ outDir: badKeyDir, taskIds: ["saas-dashboard"], includeScreenshots: false, replace: true }),
    (err) => err?.code === "invalid-target",
  );
  assert.equal(readFileSync(join(badKeyDir, "public", "keep.txt"), "utf8"), "keep");

  // Prototype keys & tampered manifests fail closed.
  const protoRev = join(dir, "proto.json");
  writeFileSync(protoRev, '{"reviewerId":"bad","isHuman":false,"__proto__":{"polluted":true},"evaluations":[]}');
  assert.equal(await runCliCommand("benchmark", ["blind-score", "--pack", pack.manifestPath, "--key", pack.keyPath, "--reviews", `${protoRev},${r2Path}`, "--json"], { version: "0.1.0", stdout: () => {}, stderr: () => {} }), 2);

  const tamperedPack = join(dir, "tampered-manifest.json");
  writeFileSync(tamperedPack, `${manifestRaw} `);
  assert.throws(
    () => scoreBlindedEvaluationPack({ packPath: tamperedPack, keyPath: pack.keyPath, reviews: [r1, r2] }),
    (err) => err?.code === "pack-key-mismatch",
  );

  // CLI compare, blind-pack (plus empty outDir guard), and SDK parity.
  assert.equal(await runCliCommand("benchmark", ["blind-pack", "   ", "--no-screenshots"], { version: "0.1.0", stdout: () => {}, stderr: () => {} }), 2);
  let bpOut = "";
  let bpErr = "";
  const cliPackDir = join(dir, "cli-pack");
  assert.equal(
    await runCliCommand("benchmark", ["blind-pack", cliPackDir, "--task", "saas-dashboard", "--no-screenshots", "--replace", "--json"], {
      version: "0.1.0",
      stdout: (s) => { bpOut += s; },
      stderr: (s) => { bpErr += s; },
    }),
    0,
    bpErr,
  );
  const bpJson = JSON.parse(bpOut);
  assert.ok(bpJson.manifestPath.endsWith("manifest.json"));
  assert.equal(bpJson.taskCount, 1);

  let cmpOut = "";
  assert.equal(await runCliCommand("benchmark", ["compare", "--task", "saas-dashboard", "--json"], { version: "0.1.0", stdout: (s) => { cmpOut += s; }, stderr: () => {} }), 0);
  const cmpJson = JSON.parse(cmpOut);
  assert.equal(cmpJson.taskCount, 1);
  assert.equal(sdk.runComparativeEvaluation, runComparativeEvaluation);
  assert.equal(sdk.createBlindedEvaluationPack, createBlindedEvaluationPack);
  assert.equal(sdk.scoreBlindedEvaluationPack, scoreBlindedEvaluationPack);
}));
