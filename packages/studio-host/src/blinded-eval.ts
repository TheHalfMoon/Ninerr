// Separately versioned blinded multimodal AI evaluation protocol (`ninerr.blinded-ai-eval.v1`).
// Generates scrubbed, order-randomized public evaluation packs (HTML + desktop & mobile PNGs)
// with an isolated private unblinding key, validates >=2 independent non-human reviewer scores,
// computes inter-rater agreement, and labels every score explicitly as AI-generated (`isHumanJudgment: false`).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { discoverBrowser, renderAndInspect } from "@ninerr/vision";
import { COMPARATIVE_TASKS, renderComparativeTaskHtmlArtifacts, type ComparativeArmId } from "./comparative-eval.ts";
import { StudioError } from "./errors.ts";
import { assertNoSymlinkPath } from "./redesign.ts";
import { ensureRealDirectory } from "./research.ts";
import { writeTrustedFile } from "./trusted-file.ts";
import { checkLeafFileWritable, lstatOrNull, validateSafePathSegments } from "./workflow.ts";

export const BLINDED_EVAL_SCHEMA = "ninerr.blinded-ai-eval.v1";
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const ARM_ORDER: readonly ComparativeArmId[] = ["armA", "armB", "armC"];

export interface BlindedCandidateScoreInput {
  taskId: string;
  candidateId: string;
  aesthetic: number;
  ux: number;
  rationale?: string;
}

export interface BlindedReviewerSubmission {
  reviewerId: string;
  modelFamily: string;
  isHuman: false;
  evaluations: BlindedCandidateScoreInput[];
}

const sha256 = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffledArms(rng: () => number): ComparativeArmId[] {
  const arr = [...ARM_ORDER];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Remove any system-identifying attributes, comments, or titles from candidate HTML
 * before persisting into the public evaluation folder.
 */
export function scrubCandidateHtml(html: string): string {
  const scrubbed = String(html ?? "")
    .replace(/<!--[\s\S]*?-->/gu, "")
    .replace(/<title>[\s\S]*?<\/title>/iu, "<title>UI Evaluation Candidate</title>")
    .replaceAll("data-ninerr-", "data-ui-")
    .replaceAll("ninerr-", "ui-")
    .replace(/ninerr/giu, "candidate-system");
  if (/\b(?:armA|armB|armC|ninerr|unassisted-agent|static-skill-baseline)\b/iu.test(scrubbed)) {
    throw new StudioError(500, "blinding-leak", "scrubbed candidate HTML still contains an identifying token");
  }
  return scrubbed;
}

function assertCleanDirectoryTree(absDir: string): void {
  const stat = lstatOrNull(absDir);
  if (stat === null) return;
  assertNoSymlinkPath(absDir, "outDir");
  if (!stat.isDirectory()) {
    throw new StudioError(409, "invalid-outdir", `${JSON.stringify(absDir)} exists and is not a directory`);
  }
}

function readBoundedJsonFile(filePath: string, label: string): { raw: string; parsed: unknown } {
  const st = lstatOrNull(filePath);
  if (st === null || st.isSymbolicLink() || !st.isFile()) {
    throw new StudioError(404, "missing-file", `${label} ${JSON.stringify(filePath)} must exist as a regular non-symlink file`);
  }
  if (st.size > 8 * 1024 * 1024) {
    throw new StudioError(413, "file-too-large", `${label} exceeds 8 MiB`);
  }
  const raw = readFileSync(filePath, "utf8");
  const parsed = JSON.parse(raw);
  assertNoForbiddenKeys(parsed, label, 0);
  return { raw, parsed };
}

function assertNoForbiddenKeys(value: unknown, label: string, depth: number): void {
  if (depth > 64) throw new StudioError(400, "deep-json", `${label} exceeds max JSON depth`);
  if (value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) assertNoForbiddenKeys(value[i], `${label}[${i}]`, depth + 1);
    return;
  }
  for (const key of Object.getOwnPropertyNames(value)) {
    if (FORBIDDEN_KEYS.has(key)) throw new StudioError(400, "disallowed-key", `${label} contains disallowed key ${JSON.stringify(key)}`);
  }
  for (const key of Object.keys(value)) {
    assertNoForbiddenKeys((value as Record<string, unknown>)[key], `${label}.${key}`, depth + 1);
  }
}

/**
 * Build a blinded, order-randomized public multimodal evaluation pack plus a separate
 * trusted unblinding key outside the public subfolder.
 */
export async function createBlindedEvaluationPack({
  outDir,
  taskIds,
  seed = 20261202,
  includeScreenshots = true,
  replace = false,
}: {
  outDir: string;
  taskIds?: string[];
  seed?: number;
  includeScreenshots?: boolean;
  replace?: boolean;
}) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new StudioError(400, "invalid-seed", "seed must be an unsigned 32-bit integer");
  }
  const safeOutRel = validateSafePathSegments(outDir, "outDir", "dir");
  const absOut = resolve(safeOutRel);
  assertCleanDirectoryTree(absOut);
  const existing = lstatOrNull(absOut);
  if (existing !== null && readdirSync(absOut).length > 0 && !replace) {
    throw new StudioError(409, "outdir-not-empty", `output directory ${JSON.stringify(outDir)} is not empty; pass replace: true to overwrite`);
  }

  const uniqueIds = taskIds && taskIds.length > 0 ? [...new Set(taskIds)] : null;
  const selected = uniqueIds !== null
    ? uniqueIds.map((id) => {
        const found = COMPARATIVE_TASKS.find((t) => t.id === id);
        if (!found) throw new StudioError(400, "unknown-comparative-task", `unknown task ${JSON.stringify(id)}`);
        return found;
      })
    : [...COMPARATIVE_TASKS];

  let browserPath: string | null = null;
  let visionNote: string | null = null;
  if (includeScreenshots) {
    try {
      browserPath = discoverBrowser();
      if (!browserPath) visionNote = "no local Chromium/Edge/Chrome browser detected; generated blinded HTML candidates without PNG screenshots";
    } catch (error) {
      browserPath = null;
      visionNote = `browser discovery failed (${error instanceof Error ? error.message : String(error)}); generated blinded HTML only`;
    }
  }

  if (existing !== null && replace) {
    rmSync(join(absOut, "public"), { recursive: true, force: true, maxRetries: 3 });
  }
  const realOut = ensureRealDirectory(absOut, "outDir");
  const publicDir = join(realOut, "public");
  const candidatesDir = join(publicDir, "candidates");
  const screenshotsDir = join(publicDir, "screenshots");
  mkdirSync(candidatesDir, { recursive: true });
  mkdirSync(screenshotsDir, { recursive: true });

  const keyPath = join(realOut, "private-unblind-key.json");
  const keyConflict = checkLeafFileWritable(keyPath, "private-unblind-key.json", replace, "blind-pack");
  if (keyConflict !== null) {
    throw new StudioError(409, "key-exists", keyConflict);
  }

  const manifestTasks = [];
  const keyMapping: Record<string, Record<string, ComparativeArmId>> = Object.create(null);
  const rng = mulberry32(seed);

  for (const spec of selected) {
    const renderedArms = renderComparativeTaskHtmlArtifacts(spec);
    const order = shuffledArms(rng);
    const candidates = [];
    const taskKey: Record<string, ComparativeArmId> = Object.create(null);

    for (let idx = 0; idx < order.length; idx += 1) {
      const armId = order[idx];
      const candidateId = `candidate-${idx + 1}`;
      taskKey[candidateId] = armId;
      const scrubbed = scrubCandidateHtml(renderedArms.arms[armId]);
      const htmlFile = `${spec.id}-${candidateId}.html`;
      const htmlPath = join(candidatesDir, htmlFile);
      writeFileSync(htmlPath, scrubbed, "utf8");

      const shotPaths: Record<string, string> = {};
      if (includeScreenshots && browserPath) {
        const res = await renderAndInspect({
          html: scrubbed,
          viewports: ["desktop", "mobile"],
          colorScheme: spec.themePreference === "dark" ? "dark" : "light",
          captureScreenshot: true,
          fullPage: true,
          browserPath,
        });
        for (const cap of res.captures) {
          if (!Buffer.isBuffer(cap.pngBuffer) || cap.pngBuffer.length === 0) continue;
          const pngFile = `${spec.id}-${candidateId}-${cap.viewport.id}.png`;
          writeFileSync(join(screenshotsDir, pngFile), cap.pngBuffer);
          shotPaths[cap.viewport.id] = `screenshots/${pngFile}`;
        }
      }

      candidates.push({
        candidateId,
        htmlFile: `candidates/${htmlFile}`,
        htmlSha256: sha256(scrubbed),
        screenshots: shotPaths,
      });
    }

    keyMapping[spec.id] = taskKey;
    manifestTasks.push({
      taskId: spec.id,
      category: spec.category,
      title: spec.title,
      direction: spec.direction,
      themePreference: spec.themePreference,
      candidates,
    });
  }

  const manifest = {
    schema: BLINDED_EVAL_SCHEMA,
    evaluationType: "blinded-multimodal-ai",
    isHumanJudgment: false,
    humanRubricStatus: "unmeasured-pending-human-evaluation",
    createdAt: new Date().toISOString(),
    seed,
    screenshotsIncluded: includeScreenshots && browserPath !== null,
    ...(visionNote ? { visionNote } : {}),
    rubric: {
      aesthetic: { maxPoints: 20, description: "Visual craft, typography, hierarchy, whitespace restraint, and domain fit (AI-evaluated only; never human)." },
      ux: { maxPoints: 15, description: "Flow clarity, scannability, action affordances, and RTL/responsive coherence (AI-evaluated only; never human)." },
    },
    taskCount: manifestTasks.length,
    tasks: manifestTasks,
  };

  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`;
  const manifestPath = join(publicDir, "blinded-manifest.json");
  writeFileSync(manifestPath, manifestText, "utf8");

  const keyRecord = {
    schema: BLINDED_EVAL_SCHEMA,
    packSha256: sha256(manifestText),
    seed,
    mapping: keyMapping,
  };
  writeTrustedFile(keyPath, `${JSON.stringify(keyRecord, null, 2)}\n`);

  return {
    schema: BLINDED_EVAL_SCHEMA,
    isHumanJudgment: false as const,
    humanRubricStatus: "unmeasured-pending-human-evaluation" as const,
    publicDir,
    manifestPath,
    keyPath,
    packSha256: keyRecord.packSha256,
    taskCount: manifestTasks.length,
    screenshotsIncluded: manifest.screenshotsIncluded,
    ...(visionNote ? { visionNote } : {}),
  };
}

/**
 * Validate independent non-human reviewer scores against a blinded pack + private unblinding key,
 * compute inter-rater agreement, and unblind scores without ever masking AI judgments as human.
 */
interface BlindedKeyRecord {
  schema?: string;
  packSha256?: string;
  mapping?: Record<string, Record<string, ComparativeArmId>>;
}

interface BlindedPackRecord {
  schema?: string;
  tasks?: Array<{
    taskId: string;
    category: string;
    title: string;
    candidates?: Array<{ candidateId: string }>;
  }>;
}

export function scoreBlindedEvaluationPack({
  packPath,
  keyPath,
  reviews,
}: {
  packPath: string;
  keyPath: string;
  reviews: BlindedReviewerSubmission[];
}) {
  if (!Array.isArray(reviews) || reviews.length < 2) {
    throw new StudioError(400, "insufficient-reviewers", "at least 2 independent AI reviewer submissions are required");
  }

  const { raw: packRaw, parsed: packParsed } = readBoundedJsonFile(assertNoSymlinkPath(resolve(packPath), "packPath"), "packPath");
  const pack = packParsed as BlindedPackRecord;
  if (pack?.schema !== BLINDED_EVAL_SCHEMA || !Array.isArray(pack?.tasks)) {
    throw new StudioError(400, "invalid-pack", `manifest at ${JSON.stringify(packPath)} is not a valid ${BLINDED_EVAL_SCHEMA} pack`);
  }

  const { parsed: keyParsed } = readBoundedJsonFile(assertNoSymlinkPath(resolve(keyPath), "keyPath"), "keyPath");
  const key = keyParsed as BlindedKeyRecord;
  if (key?.schema !== BLINDED_EVAL_SCHEMA || typeof key?.packSha256 !== "string" || !key?.mapping) {
    throw new StudioError(400, "invalid-key", "unblinding key is malformed");
  }
  if (key.packSha256 !== sha256(packRaw)) {
    throw new StudioError(409, "pack-key-mismatch", "blinded manifest digest does not match unblinding key");
  }

  const expectedPairs = new Set<string>();
  for (const t of pack.tasks) {
    for (const c of t.candidates ?? []) expectedPairs.add(`${t.taskId}::${c.candidateId}`);
  }

  const seenReviewers = new Set<string>();
  const indexedReviews: Array<{
    reviewerId: string;
    modelFamily: string;
    isHuman: false;
    byPair: Map<string, { aesthetic: number; ux: number; total35: number; rationale: string }>;
  }> = [];

  for (const rev of reviews) {
    if (!rev || typeof rev !== "object") {
      throw new StudioError(400, "invalid-review", "reviewer entry must be an object");
    }
    if (rev.isHuman !== false) {
      throw new StudioError(422, "human-score-prohibited", "blinded-ai-eval accepts only explicitly labeled non-human reviewers (isHuman: false); human rubrics remain null until human evaluation");
    }
    if (typeof rev.reviewerId !== "string" || rev.reviewerId.trim() === "" || seenReviewers.has(rev.reviewerId.trim())) {
      throw new StudioError(400, "invalid-reviewer-id", `duplicate or empty reviewerId: ${String(rev.reviewerId)}`);
    }
    const reviewerId = rev.reviewerId.trim();
    seenReviewers.add(reviewerId);
    const modelFamily = typeof rev.modelFamily === "string" && rev.modelFamily.trim() !== "" ? rev.modelFamily.trim() : "unspecified-model";

    if (!Array.isArray(rev.evaluations)) {
      throw new StudioError(400, "invalid-evaluations", `reviewer ${reviewerId} evaluations must be an array`);
    }
    const byPair = new Map<string, { aesthetic: number; ux: number; total35: number; rationale: string }>();
    for (const item of rev.evaluations) {
      if (!item || typeof item !== "object" || typeof item.taskId !== "string" || typeof item.candidateId !== "string") {
        throw new StudioError(400, "invalid-evaluation-item", `reviewer ${reviewerId} has a malformed evaluation entry`);
      }
      const pairKey = `${item.taskId}::${item.candidateId}`;
      if (!expectedPairs.has(pairKey)) {
        throw new StudioError(400, "unknown-candidate", `reviewer ${reviewerId} scored unknown candidate ${pairKey}`);
      }
      if (byPair.has(pairKey)) {
        throw new StudioError(400, "duplicate-candidate-score", `reviewer ${reviewerId} scored ${pairKey} more than once`);
      }
      if (typeof item.aesthetic !== "number" || !Number.isFinite(item.aesthetic) || item.aesthetic < 0 || item.aesthetic > 20) {
        throw new StudioError(400, "invalid-aesthetic-score", `aesthetic score must be within 0..20 for ${pairKey}`);
      }
      if (typeof item.ux !== "number" || !Number.isFinite(item.ux) || item.ux < 0 || item.ux > 15) {
        throw new StudioError(400, "invalid-ux-score", `ux score must be within 0..15 for ${pairKey}`);
      }
      const total35 = Math.round((item.aesthetic + item.ux) * 100) / 100;
      byPair.set(pairKey, {
        aesthetic: item.aesthetic,
        ux: item.ux,
        total35,
        rationale: typeof item.rationale === "string" ? item.rationale.trim().slice(0, 400) : "",
      });
    }
    if (byPair.size !== expectedPairs.size) {
      throw new StudioError(400, "incomplete-review", `reviewer ${reviewerId} scored ${byPair.size} of ${expectedPairs.size} expected task-candidate pairs`);
    }
    indexedReviews.push({ reviewerId, modelFamily, isHuman: false, byPair });
  }

  // Compute inter-rater agreement across all reviewer pairs.
  let diffPairs = 0;
  let sumAbsAesthetic = 0;
  let sumAbsUx = 0;
  let sumAbsTotal = 0;
  let within3Count = 0;
  let rankComparable = 0;
  let rankConcordant = 0;

  for (let i = 0; i < indexedReviews.length; i += 1) {
    for (let j = i + 1; j < indexedReviews.length; j += 1) {
      const rA = indexedReviews[i];
      const rB = indexedReviews[j];
      for (const pairKey of expectedPairs) {
        const sA = rA.byPair.get(pairKey)!;
        const sB = rB.byPair.get(pairKey)!;
        const dAes = Math.abs(sA.aesthetic - sB.aesthetic);
        const dUx = Math.abs(sA.ux - sB.ux);
        const dTot = Math.abs(sA.total35 - sB.total35);
        diffPairs += 1;
        sumAbsAesthetic += dAes;
        sumAbsUx += dUx;
        sumAbsTotal += dTot;
        if (dTot <= 3) within3Count += 1;
      }
      for (const t of pack.tasks) {
        const cands = t.candidates ?? [];
        for (let a = 0; a < cands.length; a += 1) {
          for (let b = a + 1; b < cands.length; b += 1) {
            const k1 = `${t.taskId}::${cands[a].candidateId}`;
            const k2 = `${t.taskId}::${cands[b].candidateId}`;
            const d1 = rA.byPair.get(k1)!.total35 - rA.byPair.get(k2)!.total35;
            const d2 = rB.byPair.get(k1)!.total35 - rB.byPair.get(k2)!.total35;
            const s1 = d1 === 0 ? 0 : d1 > 0 ? 1 : -1;
            const s2 = d2 === 0 ? 0 : d2 > 0 ? 1 : -1;
            rankComparable += 1;
            if (s1 === s2) rankConcordant += 1;
          }
        }
      }
    }
  }

  // Unblind and aggregate per arm & per task while preserving individual reviewer scores.
  const armAccum: Record<ComparativeArmId, { count: number; aestheticSum: number; uxSum: number; totalSum: number; wins: number }> = {
    armA: { count: 0, aestheticSum: 0, uxSum: 0, totalSum: 0, wins: 0 },
    armB: { count: 0, aestheticSum: 0, uxSum: 0, totalSum: 0, wins: 0 },
    armC: { count: 0, aestheticSum: 0, uxSum: 0, totalSum: 0, wins: 0 },
  };

  const taskResults = [];
  for (const t of pack.tasks) {
    const taskMap = key.mapping[t.taskId];
    const perArm: Record<ComparativeArmId, { aestheticMean: number; uxMean: number; total35Mean: number; candidateId: string; reviewerScores: Array<{ reviewerId: string; modelFamily: string; isHuman: false; aesthetic: number; ux: number; total35: number; rationale: string }> }> = Object.create(null);
    let bestArm: ComparativeArmId | null = null;
    let bestMean = -1;

    for (const c of t.candidates ?? []) {
      const armId = taskMap?.[c.candidateId] as ComparativeArmId | undefined;
      if (!armId || !ARM_ORDER.includes(armId)) {
        throw new StudioError(400, "corrupt-key-mapping", `missing arm mapping for ${t.taskId} ${c.candidateId}`);
      }
      const pairKey = `${t.taskId}::${c.candidateId}`;
      const reviewerScores = indexedReviews.map((r) => {
        const s = r.byPair.get(pairKey)!;
        return {
          reviewerId: r.reviewerId,
          modelFamily: r.modelFamily,
          isHuman: false as const,
          aesthetic: s.aesthetic,
          ux: s.ux,
          total35: s.total35,
          rationale: s.rationale,
        };
      });
      const aestheticMean = Math.round((reviewerScores.reduce((acc, x) => acc + x.aesthetic, 0) / reviewerScores.length) * 100) / 100;
      const uxMean = Math.round((reviewerScores.reduce((acc, x) => acc + x.ux, 0) / reviewerScores.length) * 100) / 100;
      const total35Mean = Math.round((aestheticMean + uxMean) * 100) / 100;
      perArm[armId] = { candidateId: c.candidateId, aestheticMean, uxMean, total35Mean, reviewerScores };
      armAccum[armId].count += 1;
      armAccum[armId].aestheticSum += aestheticMean;
      armAccum[armId].uxSum += uxMean;
      armAccum[armId].totalSum += total35Mean;
      if (total35Mean > bestMean) {
        bestMean = total35Mean;
        bestArm = armId;
      }
    }
    if (bestArm !== null) armAccum[bestArm].wins += 1;
    taskResults.push({
      taskId: t.taskId,
      category: t.category,
      title: t.title,
      winner: bestArm,
      arms: perArm,
    });
  }

  const armSummary = Object.fromEntries(
    ARM_ORDER.map((armId) => {
      const a = armAccum[armId];
      const n = a.count || 1;
      return [
        armId,
        {
          taskCount: a.count,
          wins: a.wins,
          aestheticMean20: Math.round((a.aestheticSum / n) * 100) / 100,
          uxMean15: Math.round((a.uxSum / n) * 100) / 100,
          totalMean35: Math.round((a.totalSum / n) * 100) / 100,
          isHumanJudgment: false as const,
        },
      ];
    }),
  );

  return {
    schema: BLINDED_EVAL_SCHEMA,
    evaluationType: "blinded-multimodal-ai" as const,
    isHumanJudgment: false as const,
    humanRubricStatus: "unmeasured-pending-human-evaluation" as const,
    humanJudgments: { aesthetic: null, ux: null },
    scoredAt: new Date().toISOString(),
    packSha256: key.packSha256,
    reviewerCount: indexedReviews.length,
    reviewers: indexedReviews.map((r) => ({ reviewerId: r.reviewerId, modelFamily: r.modelFamily, isHuman: false as const })),
    agreement: {
      comparedCandidatePairs: diffPairs,
      meanAbsDiffAesthetic20: Math.round((sumAbsAesthetic / (diffPairs || 1)) * 100) / 100,
      meanAbsDiffUx15: Math.round((sumAbsUx / (diffPairs || 1)) * 100) / 100,
      meanAbsDiffTotal35: Math.round((sumAbsTotal / (diffPairs || 1)) * 100) / 100,
      within3PtsRate: Math.round((within3Count / (diffPairs || 1)) * 1000) / 1000,
      pairwiseRankConcordance: Math.round((rankConcordant / (rankComparable || 1)) * 1000) / 1000,
    },
    armSummary,
    tasks: taskResults,
    packDirName: basename(resolve(packPath, "..")),
  };
}
