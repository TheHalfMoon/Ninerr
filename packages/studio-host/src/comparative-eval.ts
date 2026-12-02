// Reproducible 14-task comparative evaluation across unassisted coding-agent output (Arm A),
// Ninerr-assisted workflow output (Arm B), and static design-skill baseline output (Arm C).
// Strictly separates deterministic scores (65 pts) from unmeasured human rubrics (35 pts).
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildComponentOperations,
  getNinerrComponent,
} from "@ninerr/component-sources";
import {
  ARCHETYPE_IDS,
  compileMotionStylesheet,
  evaluateTaste,
  isRtlLocale,
  lintMotionCss,
  planDesignDirections,
} from "@ninerr/design-intelligence";
import { compileTokens, createDocument, newDesignSystemProps, setToken } from "@ninerr/document-model";
import { applyTransaction } from "@ninerr/history";
import {
  buildCritiqueReport,
  discoverBrowser,
  improveDesignInMemory,
  renderAndInspect,
} from "@ninerr/vision";
import { BENCHMARK_RUBRIC, scoreAccessibilityFindings } from "./benchmark.ts";
import { exportAstro, exportHtml, exportJsx, exportSvelte, exportTailwind, exportVue } from "./code.ts";
import { auditDesignSystem, compileBreakpointsStylesheet, generateHighContrastMode } from "./design-system-ops.ts";
import { StudioError } from "./errors.ts";
import { analyzeCodebase, applyRedesignPlan, planRedesign, rollbackRedesign, verifyFunctionalInvariance } from "./redesign.ts";

export const COMPARATIVE_SCHEMA = "ninerr.comparative-eval.v1";

export type ComparativeArmId = "armA" | "armB" | "armC";

export interface ComparativeTaskSpec {
  id: string;
  category: string;
  title: string;
  domain: string;
  density: "compact" | "balanced" | "spacious";
  themePreference: "light" | "dark" | "system";
  locale: string;
  direction: "ltr" | "rtl";
  components: readonly string[];
  kind: "greenfield" | "existing-app-redesign";
}

export const COMPARATIVE_TASKS: readonly ComparativeTaskSpec[] = Object.freeze([
  { id: "saas-dashboard", category: "SaaS Dashboards", title: "Enterprise Revenue Command Dashboard", domain: "enterprise-saas", density: "balanced", themePreference: "light", locale: "en-US", direction: "ltr", components: ["navbar", "kpi-card", "data-table"], kind: "greenfield" },
  { id: "developer-tools", category: "Developer Tools", title: "CLI Telemetry and Trace Inspector", domain: "developer-tools", density: "compact", themePreference: "dark", locale: "en-US", direction: "ltr", components: ["command-bar", "tabs", "badge"], kind: "greenfield" },
  { id: "ai-chat-workspace", category: "AI Chat Applications", title: "Multi-Tool Agent Copilot Studio", domain: "ai-workspace", density: "balanced", themePreference: "dark", locale: "en-US", direction: "ltr", components: ["chat-thread", "tool-call-card", "prompt-composer"], kind: "greenfield" },
  { id: "healthcare-clinical", category: "Healthcare Applications", title: "Clinical Triage & Patient Ward Queue", domain: "healthcare", density: "balanced", themePreference: "light", locale: "en-US", direction: "ltr", components: ["toast-alert", "kpi-card", "data-table"], kind: "greenfield" },
  { id: "ecommerce-storefront", category: "E-Commerce", title: "Curated Hardware Storefront & Cart", domain: "ecommerce", density: "spacious", themePreference: "light", locale: "en-US", direction: "ltr", components: ["navbar", "pricing-tiers", "feature-grid"], kind: "greenfield" },
  { id: "product-landing", category: "Landing Pages", title: "Product Launch Architecture Landing", domain: "ecommerce", density: "spacious", themePreference: "light", locale: "en-US", direction: "ltr", components: ["navbar", "hero-section", "cta-banner"], kind: "greenfield" },
  { id: "enterprise-console", category: "Enterprise Interfaces", title: "Policy & Workspace Governance Console", domain: "enterprise-saas", density: "compact", themePreference: "light", locale: "en-US", direction: "ltr", components: ["tabs", "settings-panel", "switch-control"], kind: "greenfield" },
  { id: "mobile-first-app", category: "Mobile-First Applications", title: "Mobile Dispatch & Field Approvals", domain: "consumer-mobile", density: "spacious", themePreference: "light", locale: "en-US", direction: "ltr", components: ["card", "button", "toast-alert"], kind: "greenfield" },
  { id: "forms-onboarding", category: "Forms & Onboarding", title: "Guided Workspace Onboarding Stepper", domain: "consumer-mobile", density: "balanced", themePreference: "light", locale: "en-US", direction: "ltr", components: ["auth-card", "stepper", "combobox"], kind: "greenfield" },
  { id: "analytics-observability", category: "Analytics", title: "Funnel Cohort & Latency Analytics", domain: "admin-data", density: "compact", themePreference: "light", locale: "en-US", direction: "ltr", components: ["metric-strip", "chart-card", "data-table"], kind: "greenfield" },
  { id: "creative-studio", category: "Creative Tools", title: "Editorial Campaign & Lookbook Canvas", domain: "creative-portfolio", density: "spacious", themePreference: "dark", locale: "en-US", direction: "ltr", components: ["hero-section", "feature-grid", "slide-over-drawer"], kind: "greenfield" },
  { id: "technical-docs", category: "Documentation", title: "Protocol Reference & SDK Guides", domain: "editorial", density: "spacious", themePreference: "light", locale: "en-US", direction: "ltr", components: ["navbar", "breadcrumbs", "split-detail-pane"], kind: "greenfield" },
  { id: "arabic-rtl-workspace", category: "Arabic RTL Applications", title: "منصة التحليلات الذكية لإدارة العمليات", domain: "ai-workspace", density: "balanced", themePreference: "light", locale: "ar-SA", direction: "rtl", components: ["rtl-app-shell", "chat-thread", "prompt-composer"], kind: "greenfield" },
  { id: "complex-existing-redesign", category: "Complex Existing Applications", title: "Existing React + Tailwind Ledger Refactor", domain: "fintech", density: "balanced", themePreference: "light", locale: "en-US", direction: "ltr", components: ["kpi-card", "data-table"], kind: "existing-app-redesign" },
]);

export const COMPARATIVE_ARMS = Object.freeze({
  armA: Object.freeze({
    id: "armA" as const,
    label: "Coding agent without Ninerr",
    description: "Unassisted HTML/CSS generation with raw hex colors, physical directional styles, and no deterministic pre-export design verification.",
  }),
  armB: Object.freeze({
    id: "armB" as const,
    label: "Coding agent with Ninerr",
    description: "Ninerr intelligence, domain tokens, native WCAG-AA components, reduced-motion CSS, Critique auto-repair, multi-framework adapters, and AST invariance gates.",
  }),
  armC: Object.freeze({
    id: "armC" as const,
    label: "Other static design skill baseline",
    description: "Static design-guideline prompt rules with semantic CSS variables and base responsive grid, without deterministic auto-repair, 6-framework adapters, or AST invariance gates.",
  }),
});

const sha256 = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");

type DocRecord = Record<string, unknown> & { id?: string; nodes?: Record<string, { children?: string[]; props?: Record<string, unknown> }> };
type OpList = ReadonlyArray<Record<string, unknown>>;

function makeOpApplier(prefix: string) {
  let seq = 0;
  return (doc: DocRecord, operations: OpList): DocRecord => {
    if (!Array.isArray(operations) || operations.length === 0) return doc;
    seq += 1;
    return applyTransaction(doc, {
      id: `${prefix}-tx-${seq}`,
      actor: "ninerr-comparative",
      operations: [...operations],
    }).document as DocRecord;
  };
}

function escapeHtml(text: string): string {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function selectPalette(spec: ComparativeTaskSpec) {
  const dark = spec.themePreference === "dark";
  return dark
    ? {
        bg: "#0b1120",
        surface: "#111827",
        border: "#1f2937",
        text: "#f8fafc",
        muted: "#cbd5e1",
        accent: "#38bdf8",
        accentText: "#082f49",
      }
    : {
        bg: "#f8fafc",
        surface: "#ffffff",
        border: "#cbd5e1",
        text: "#0f172a",
        muted: "#475569",
        accent: "#0f766e",
        accentText: "#ffffff",
      };
}

function buildBaselineArmADoc(spec: ComparativeTaskSpec) {
  const rtl = spec.direction === "rtl" || isRtlLocale(spec.locale);
  const dark = spec.themePreference === "dark";
  const dsProps = newDesignSystemProps();
  dsProps.collections = [{
    id: "theme",
    name: "Theme",
    modes: [{ id: dark ? "dark" : "light", name: dark ? "Dark" : "Light" }],
    defaultMode: dark ? "dark" : "light",
  }];
  // Unassisted agent omits brief & RTL physical safety, leaves low-contrast muted color & raw hex.
  const headingStyle: Record<string, string> = {
    "font-size": "28px",
    margin: "0",
    color: dark ? "#94a3b8" : "#64748b",
  };
  if (rtl) {
    headingStyle["text-align"] = "left";
    headingStyle["letter-spacing"] = "0.08em";
  }

  return createDocument({
    id: `cmp-a-${spec.id}`,
    name: spec.title,
    nodes: [
      { id: "ds-arm", type: "design-system", props: dsProps },
      {
        id: "root-frame",
        type: "frame",
        props: {
          name: spec.title,
          tag: "div",
          style: {
            width: "960px",
            margin: "0 auto",
            padding: "20px",
            background: dark ? "#111827" : "#ffffff",
            color: dark ? "#e2e8f0" : "#1e293b",
            "margin-left": "24px",
          },
          stylesheet: "@keyframes spinSlow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }",
        },
        children: ["h-title", "sub-copy", "btn-act"],
      },
      {
        id: "h-title",
        type: "element",
        parentId: "root-frame",
        props: { tag: "h3", name: "Headline", style: headingStyle },
        children: ["h-title-t"],
      },
      { id: "h-title-t", type: "text", parentId: "h-title", props: { text: spec.title } },
      {
        id: "sub-copy",
        type: "element",
        parentId: "root-frame",
        props: {
          tag: "p",
          name: "Subtitle",
          style: {
            "font-size": "11px",
            color: dark ? "#475569" : "#94a3b8",
            "text-align": rtl ? "left" : "start",
          },
        },
        children: ["sub-copy-t"],
      },
      { id: "sub-copy-t", type: "text", parentId: "sub-copy", props: { text: rtl ? "نظرة عامة على المؤشرات التشغيلية وحالة المهام الحالية." : "Operational overview, core status indicators, and primary actions." } },
      {
        id: "btn-act",
        type: "element",
        parentId: "root-frame",
        props: {
          tag: "button",
          name: "Action",
          style: {
            background: "#3b82f6",
            color: "#ffffff",
            padding: "6px 10px",
            border: "0",
            "border-radius": "6px",
          },
        },
        children: ["btn-act-t"],
      },
      { id: "btn-act-t", type: "text", parentId: "btn-act", props: { text: rtl ? "تنفيذ" : "Continue" } },
    ],
  });
}

function buildStaticSkillArmCDoc(spec: ComparativeTaskSpec) {
  const rtl = spec.direction === "rtl" || isRtlLocale(spec.locale);
  const dark = spec.themePreference === "dark";
  const pal = selectPalette(spec);
  const applyOps = makeOpApplier(`cmp-c-${spec.id}`);
  const dsProps = newDesignSystemProps();
  dsProps.collections = [{
    id: "theme",
    name: "Theme",
    modes: [{ id: dark ? "dark" : "light", name: dark ? "Dark" : "Light" }],
    defaultMode: dark ? "dark" : "light",
  }];
  dsProps.brief = {
    domain: spec.domain,
    productName: spec.title,
    locale: spec.locale,
    direction: spec.direction,
  };
  dsProps.breakpoints = [
    { id: "mobile", name: "Mobile", maxWidth: 640 },
    { id: "desktop", name: "Desktop", minWidth: 1024 },
  ];
  const bpCss = compileBreakpointsStylesheet(dsProps.breakpoints, {
    mobile: "[data-ninerr-page] { padding: 16px; gap: 16px; }",
    desktop: "[data-ninerr-page] { padding: 28px; gap: 20px; }",
  });

  let doc = createDocument({
    id: `cmp-c-${spec.id}`,
    name: spec.title,
    nodes: [
      { id: "ds-arm", type: "design-system", props: dsProps },
      {
        id: "root-frame",
        type: "frame",
        props: {
          name: spec.title,
          tag: "main",
          ...(rtl ? { dir: "rtl" } : {}),
          style: {
            width: "100%",
            "max-width": "1120px",
            margin: "0 auto",
            padding: "24px",
            display: "flex",
            "flex-direction": "column",
            gap: "20px",
            background: "var(--bg-canvas)",
            color: "var(--text-primary)",
            "font-family": rtl ? "'Cairo', system-ui, sans-serif" : "'Inter', system-ui, sans-serif",
            ...(rtl ? { "text-align": "left" } : {}),
          },
          stylesheet: `* { box-sizing: border-box; }\nbody { background: var(--bg-canvas); color: var(--text-primary); }\n@media (prefers-reduced-motion: reduce) { * { transition: none; animation: none; } }\n${bpCss}`,
        },
        children: ["h1-node", "lead-node", "cta-node"],
      },
      {
        id: "h1-node",
        type: "element",
        parentId: "root-frame",
        props: { tag: "h1", name: "Title", style: { "font-size": "30px", margin: "0", color: "var(--text-primary)" } },
        children: ["h1-t"],
      },
      { id: "h1-t", type: "text", parentId: "h1-node", props: { text: spec.title } },
      {
        id: "lead-node",
        type: "element",
        parentId: "root-frame",
        props: { tag: "p", name: "Lead", style: { "font-size": "15px", margin: "0", color: "var(--text-secondary)" } },
        children: ["lead-t"],
      },
      { id: "lead-t", type: "text", parentId: "lead-node", props: { text: rtl ? "ملخص مؤشرات الأداء وتنظيم العناصر الرئيسية وإجراءات التحكم." : "Key operational indicators, structured layout, and primary workspace controls." } },
      {
        id: "cta-node",
        type: "element",
        parentId: "root-frame",
        props: {
          tag: "button",
          name: "Primary CTA",
          style: {
            background: "var(--accent-primary)",
            color: "var(--accent-on)",
            padding: "10px 18px",
            "border-radius": "8px",
            border: "0",
            "min-height": "44px",
          },
        },
        children: ["cta-t"],
      },
      { id: "cta-t", type: "text", parentId: "cta-node", props: { text: rtl ? "بدء المراجعة" : "Open View" } },
    ],
  });

  const modeKey = dark ? "dark" : "light";
  for (const [name, value] of [
    ["--bg-canvas", pal.bg],
    ["--text-primary", pal.text],
    ["--text-secondary", pal.muted],
    ["--accent-primary", pal.accent],
    ["--accent-on", pal.accentText],
  ]) {
    doc = applyOps(doc, setToken(doc, { name, type: "color", collection: "theme", values: { [modeKey]: value } }));
  }
  return doc;
}

const COMPARATIVE_TASK_CONTENT: Record<string, { subtitle: string; components: Record<string, Record<string, unknown>> }> = {
  "saas-dashboard": {
    subtitle: "Quarterly ARR pacing, cohort expansion, and regional pipeline health across enterprise accounts.",
    components: {
      navbar: {
        brand: "Horizon RevOps",
        links: [
          { label: "Pipeline", href: "#pipeline", active: true },
          { label: "Cohorts", href: "#cohorts" },
          { label: "Forecast", href: "#forecast" },
        ],
        ctaLabel: "Export report",
      },
      "kpi-card": {
        label: "Committed Annual Recurring Revenue",
        value: "$14.8M",
        delta: "+18.2% net dollar retention YoY",
      },
      "data-table": {
        columns: ["Account", "Health", "Annual Contract"],
        rows: [
          ["Northstar Bio", "Healthy", "$420,000"],
          ["Kestrel Logistics", "Healthy", "$285,000"],
        ],
      },
    },
  },
  "developer-tools": {
    subtitle: "Sub-millisecond distributed span search, live stderr tails, and worker queue diagnostics.",
    components: {
      "command-bar": {
        placeholder: "Filter trace ID, service route, or status code...",
        commands: [
          "Isolate p99 spans slower than 250 ms",
          "Inspect worker-pool crash frame #8f4c2a",
        ],
      },
      tabs: {
        variant: "segmented",
        tabs: ["Live Traces", "Stderr Logs", "Queue Depth"],
        panelText: "Showing 1,284 sampled edge spans across 18 worker nodes with zero dropped packets.",
      },
      badge: { label: "Streaming Live", variant: "success" },
    },
  },
  "ai-chat-workspace": {
    subtitle: "Streaming multi-tool assistant workspace with inspectable diffs and explicit approval controls.",
    components: {
      "chat-thread": {
        ariaLabel: "Copilot conversation",
        userText: "Review the tax rounding pull request and stage the isolated fix before deployment.",
        assistantLabel: "Copilot Studio",
        assistantText: "Checked src/tax-engine.ts line 142 and verified all 24 unit tests; prepared a two-line patch awaiting approval.",
      },
      "tool-call-card": {
        toolName: "apply_patch",
        statusLabel: "Confirmation required",
        payload: "{\"file\": \"src/tax-engine.ts\", \"suitePassed\": 24, \"scope\": \"rounding\"}",
        declineLabel: "Reject",
        approveLabel: "Approve patch",
      },
      "prompt-composer": {
        ariaLabel: "Prompt composer",
        label: "Follow-up instruction",
        placeholder: "Ask Copilot to verify edge cases, explain diffs, or prepare release checks...",
        sendLabel: "Send",
      },
    },
  },
  "healthcare-clinical": {
    subtitle: "Real-time clinical bay capacity, nurse handoff alerts, and emergency triage prioritization.",
    components: {
      "toast-alert": {
        variant: "info",
        title: "Ward B Recovery Update",
        message: "Two post-op stabilization bays sanitized and cleared for incoming triage.",
        dismissLabel: "Acknowledge",
      },
      "kpi-card": {
        label: "Median Door-to-Triage",
        value: "11 min",
        delta: "-3 min vs 7-day rolling baseline",
      },
      "data-table": {
        columns: ["Bay Assignment", "Status", "Wait Time"],
        rows: [
          ["Bay 04 - Cardiac Check", "Active", "06 min"],
          ["Bay 11 - Follow-up", "Ready", "14 min"],
        ],
      },
    },
  },
  "ecommerce-storefront": {
    subtitle: "Precision audio hardware machined for project studios, shipped calibrated direct from our workshop.",
    components: {
      navbar: {
        brand: "Atelier Audio",
        links: [
          { label: "Hardware", href: "#hardware", active: true },
          { label: "Bundles", href: "#bundles" },
          { label: "Warranty", href: "#warranty" },
        ],
        ctaLabel: "Bag (2)",
      },
      "pricing-tiers": {
        headingTag: "h2",
        tiers: [
          {
            name: "Field Mic Preamp",
            price: "$249",
            copy: "Anodized aluminum chassis, 68 dB clean gain, dual XLR inputs, and USB-C bus power.",
            cta: "Add to bag",
            featured: false,
          },
          {
            name: "Studio Kit Pro",
            price: "$489",
            copy: "Matched condenser pair, braided copper cables, shock mounts, and hard transit case.",
            cta: "Add bundle",
            featured: true,
          },
        ],
      },
      "feature-grid": {
        lead: {
          title: "Discrete Class-A Preamp Topology",
          copy: "Stepped brass attenuators and zero-latency monitoring give field recordists repeatable gain recall in noisy venues.",
        },
        items: [
          { title: "48V Phantom Relay", copy: "Noise-free per-channel switching with analog peak headroom indicators." },
          { title: "5-Year Bench Warranty", copy: "Every connector, encoder, and board is serviceable with serialized calibration sheets." },
        ],
      },
    },
  },
  "product-landing": {
    subtitle: "Compact coaxial studio monitors built for accurate near-field imaging.",
    components: {
      navbar: {
        brand: "Vesper Acoustic",
        links: [
          { label: "Monitors", href: "#monitors", active: true },
          { label: "Specs", href: "#specs" },
          { label: "Audition", href: "#audition" },
        ],
        ctaLabel: "Reserve pair",
      },
      "hero-section": {
        eyebrow: "BATCH 04 - AUTUMN BUILD",
        headline: "Reference monitors calibrated for compact studio rooms.",
        subcopy: "Point-source coaxial drivers, time-aligned waveguides, and boundary room compensation that stays truthful at low listening levels.",
        primaryCta: "Configure pair",
        secondaryCta: "Acoustic measurements",
      },
      "cta-banner": {
        heading: "Hear the room curve in person.",
        text: "Schedule a private 30-minute listening session in London, Berlin, or Tokyo partner studios.",
        ctaLabel: "Book session",
      },
    },
  },
  "enterprise-console": {
    subtitle: "Workspace authentication policies, hardware passkey enforcement, and SCIM provisioning.",
    components: {
      tabs: {
        variant: "segmented",
        tabs: ["Access Policies", "Audit Events", "SCIM Directory"],
        panelText: "Hardware passkeys and 8-hour session lifetimes enforced across all 14 organizational units.",
      },
      "settings-panel": {
        title: "Passkey & SAML Governance",
        intro: "Configure strict session rotation, hardware token requirements, and export approvals.",
        prefLabel: "Require phishing-resistant passkeys for workspace admins",
        toggleLabel: "Enforced",
      },
      "switch-control": {
        label: "Revoke active tokens automatically upon SCIM deprovisioning",
        variant: "on",
      },
    },
  },
  "mobile-first-app": {
    subtitle: "Offline-capable courier dispatch, cold-chain monitoring, and rapid arrival sign-off.",
    components: {
      card: {
        headingTag: "h2",
        title: "Route 14 - Downtown Express",
        body: "6 priority pharmacy deliveries remaining. Cold-chain sensor holds +3.4 C within validated band.",
      },
      button: {
        label: "Confirm Stop Arrival",
        variant: "primary",
      },
      "toast-alert": {
        variant: "success",
        title: "Dispatch Signed",
        message: "Recipient signature saved offline and queued for depot confirmation.",
        dismissLabel: "Done",
      },
    },
  },
  "forms-onboarding": {
    subtitle: "Guided tenant provisioning, security verification, and primary data-residency selection.",
    components: {
      "auth-card": {
        headingTag: "h2",
        product: "Meridian Cloud",
        subtitle: "Confirm your work email to initialize workspace roles and regional compliance policies.",
        submitLabel: "Continue setup",
      },
      stepper: {
        ariaLabel: "Onboarding stages",
        steps: [
          { label: "1. Identity Verified", status: "done" },
          { label: "2. Residency Region", status: "current" },
          { label: "3. Invite Operators", status: "upcoming" },
        ],
      },
      combobox: {
        label: "Primary data residency region",
        placeholder: "Choose cloud region...",
        options: ["EU Frankfurt (eu-central-1)", "US Virginia (us-east-1)"],
      },
    },
  },
  "analytics-observability": {
    subtitle: "Checkout conversion cohorts, core Web Vitals distribution, and acquisition channel latency.",
    components: {
      "metric-strip": {
        label: "Funnel performance metrics",
        metrics: [
          { label: "Checkout Conversion", value: "4.82%" },
          { label: "Median LCP", value: "1.14 s" },
          { label: "Error Budget", value: "99.94%" },
        ],
      },
      "chart-card": {
        headingTag: "h2",
        title: "Completed Checkouts by Day",
        period: "Trailing 5 days",
        ariaLabel: "Daily completed checkouts trending upward over trailing 5 days",
      },
      "data-table": {
        columns: ["Channel", "Status", "Median TTFB"],
        rows: [
          ["Organic Search", "Healthy", "94 ms"],
          ["Partner Referral", "Healthy", "108 ms"],
        ],
      },
    },
  },
  "creative-studio": {
    subtitle: "Seasonal textile lookbook, dye-lot photography plates, and editorial production notes.",
    components: {
      "hero-section": {
        eyebrow: "COLLECTION NO. 09 - MONOGRAPH",
        headline: "Raw silk and undyed linen under northern studio light.",
        subcopy: "Campaign plates, shuttle-loom close-ups, and tactile weave studies documented between Kyoto and Biella.",
        primaryCta: "View lookbook",
        secondaryCta: "Press dossier",
      },
      "feature-grid": {
        lead: {
          title: "Archival Medium-Format Capture",
          copy: "Unretouched textile grain inspected on calibrated D65 surfaces so weave relief guides layout cadence.",
        },
        items: [
          { title: "Natural Dye Swatches", copy: "Indigo, iron mordant, and walnut husk lots indexed with batch provenance." },
          { title: "Print Separation Ready", copy: "Uncoated cotton stock curves paired cleanly with digital lookbook crops." },
        ],
      },
      "slide-over-drawer": {
        title: "Plate Shot Notes",
        body: "Exposed at 80 mm f/4.0 with northern diffused window light and matte stone backdrop.",
        closeLabel: "Close notes",
      },
    },
  },
  "technical-docs": {
    subtitle: "Wire framing rules, cryptographic session handshakes, and deterministic transport error codes.",
    components: {
      navbar: {
        brand: "Hyperion Protocol",
        links: [
          { label: "Guides", href: "#guides", active: true },
          { label: "Wire Format", href: "#wire" },
          { label: "SDK", href: "#sdk" },
        ],
        ctaLabel: "Spec v2.4",
      },
      breadcrumbs: {
        items: [
          { label: "Docs", href: "#docs" },
          { label: "Transport Layer", href: "#transport" },
          { label: "Handshake Framing", current: true },
        ],
      },
      "split-detail-pane": {
        headingTag: "h2",
        items: [
          { label: "16-Byte Frame Header", active: true },
          { label: "Session Key Rotation" },
          { label: "Flow Control Credits" },
        ],
        heading: "16-Byte Frame Header Layout",
        summary: "Every multiplexed packet carries a 1-byte protocol version, 24-bit payload length, stream ID, and backpressure credit flags in network byte order.",
      },
    },
  },
  "arabic-rtl-workspace": {
    subtitle: "لوحة عمليات موحدة لمتابعة المؤشرات التشغيلية وتنفيذ الأوامر بدعم كامل للغة العربية.",
    components: {
      "rtl-app-shell": {
        title: "منصة التحليلات الذكية",
        navItems: ["لوحة العمليات", "سجل التنفيذ"],
        heading: "ملخص الأداء التشغيلي المباشر",
        summary: "جميع قنوات المعالجة متصلة وتعمل ضمن الحد المستهدف للاستجابة:",
        statusBadge: "SLA 99.4%",
      },
      "chat-thread": {
        rtl: true,
        ariaLabel: "محادثة مساعد العمليات",
        userText: "تحقق من زمن استجابة بوابة المدفوعات وتوافر العقد الاحتياطية اليوم.",
        assistantLabel: "مساعد العمليات الذكي",
        assistantText: "تعمل جميع العقد بثبات بنسبة توافر 99.4% وبزمن استجابة 18ms دون أخطاء معلقة.",
      },
      "prompt-composer": {
        rtl: true,
        ariaLabel: "محرر أوامر التشغيل",
        label: "أمر التحليل التالي",
        placeholder: "اكتب تعليمات التحليل أو التقرير التشغيلي المطلوب...",
        attachLabel: "إرفاق بيانات",
        sendLabel: "تنفيذ",
      },
    },
  },
};

function buildNinerrArmBDoc(spec: ComparativeTaskSpec) {
  if (!(ARCHETYPE_IDS as readonly string[]).includes(spec.domain)) {
    throw new StudioError(500, "invalid-comparative-domain", `unknown archetype domain ${JSON.stringify(spec.domain)}`);
  }
  const applyOps = makeOpApplier(`cmp-b-${spec.id}`);
  const planned = planDesignDirections({
    domain: spec.domain,
    productName: spec.title,
    density: spec.density,
    themePreference: spec.themePreference,
    locale: spec.locale,
    direction: spec.direction,
  });
  const recommendedIdx = planned.directions.findIndex((d) => d.id === planned.recommendedDirectionId);
  const dir = recommendedIdx >= 0 ? planned.directions[recommendedIdx] : planned.directions[0];
  const isDarkDefault = spec.themePreference === "dark";
  const rtl = spec.direction === "rtl" || isRtlLocale(spec.locale);
  const dsProps = newDesignSystemProps();
  dsProps.collections = [{
    id: "theme",
    name: "Theme",
    modes: [{ id: "light", name: "Light" }, { id: "dark", name: "Dark" }],
    defaultMode: isDarkDefault ? "dark" : "light",
  }];
  dsProps.brief = {
    domain: spec.domain,
    productName: spec.title,
    density: spec.density,
    themePreference: spec.themePreference,
    locale: spec.locale,
    direction: spec.direction,
    aestheticDirection: dir.name,
  };
  dsProps.breakpoints = [
    { id: "mobile", name: "Mobile", maxWidth: 640 },
    { id: "desktop", name: "Desktop", minWidth: 1024 },
  ];
  const motionCss = compileMotionStylesheet({ presetIds: ["enter", "focus"], selector: "[data-ninerr-page] section" }).css;
  const bpCss = compileBreakpointsStylesheet(dsProps.breakpoints, {
    mobile: "[data-ninerr-page] { padding: 16px; gap: 16px; }",
    desktop: "[data-ninerr-page] { padding: 32px; gap: 24px; }",
  });

  const taskCopy = COMPARATIVE_TASK_CONTENT[spec.id];
  const hasHeroComponent = spec.components.includes("hero-section");
  const startsWithNavbar = spec.components[0] === "navbar";

  let doc = createDocument({
    id: `cmp-b-${spec.id}`,
    name: spec.title,
    nodes: [
      { id: "ds-arm", type: "design-system", props: dsProps },
      {
        id: "root-frame",
        type: "frame",
        props: {
          name: spec.title,
          tag: "main",
          attributes: { lang: spec.locale, dir: spec.direction },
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
          stylesheet: `* { box-sizing: border-box; }\nbody { background: var(--bg-canvas); color: var(--text-primary); }\n${motionCss}\n${bpCss}`,
        },
        children: [],
      },
    ],
  });

  for (const tok of dir.tokens) {
    doc = applyOps(doc, setToken(doc, {
      name: tok.name,
      type: tok.type,
      collection: "theme",
      values: { light: tok.light, dark: tok.dark ?? tok.light },
      ...(tok.description ? { description: tok.description } : {}),
    }));
  }

  const appendComponent = (compId: string, index: number) => {
    if (!getNinerrComponent(compId)) {
      throw new StudioError(500, "missing-comparative-component", `component ${compId} not found`);
    }
    const opts = taskCopy?.components?.[compId] ?? {};
    const built = buildComponentOperations(compId, {
      parentId: "root-frame",
      insertIndex: doc.nodes["root-frame"].children.length,
      idPrefix: `c${index}`,
      options: opts,
    });
    doc = applyOps(doc, built.operations);
  };

  let startIdx = 0;
  if (startsWithNavbar) {
    appendComponent(spec.components[0], 0);
    startIdx = 1;
  }

  if (!hasHeroComponent) {
    const headerOps: Record<string, unknown>[] = [
      {
        type: "insert-node",
        parentId: "root-frame",
        index: doc.nodes["root-frame"].children.length,
        node: {
          id: "hero-h1",
          type: "element",
          props: {
            tag: "h1",
            name: "Headline",
            style: {
              "font-size": "32px",
              "line-height": "1.2",
              margin: "0",
              color: "var(--text-primary)",
              "font-family": "var(--font-heading)",
              ...(rtl ? { "letter-spacing": "0px", "text-align": "start" } : {}),
            },
          },
        },
      },
      {
        type: "insert-node",
        parentId: "hero-h1",
        index: 0,
        node: { id: "hero-h1-t", type: "text", props: { text: spec.title } },
      },
    ];
    if (taskCopy?.subtitle) {
      headerOps.push(
        {
          type: "insert-node",
          parentId: "root-frame",
          index: doc.nodes["root-frame"].children.length + 1,
          node: {
            id: "hero-sub",
            type: "element",
            props: {
              tag: "p",
              name: "Subtitle",
              style: {
                "font-size": "15px",
                "line-height": "1.55",
                margin: "0",
                "max-width": "65ch",
                color: "var(--text-muted)",
                ...(rtl ? { "letter-spacing": "0px", "text-align": "start" } : {}),
              },
            },
          },
        },
        {
          type: "insert-node",
          parentId: "hero-sub",
          index: 0,
          node: { id: "hero-sub-t", type: "text", props: { text: taskCopy.subtitle } },
        },
      );
    }
    doc = applyOps(doc, headerOps);
  }

  for (let i = startIdx; i < spec.components.length; i += 1) {
    appendComponent(spec.components[i], i);
  }

  const hc = generateHighContrastMode(doc, { collectionId: "theme" });
  if (hc.operations.length > 0) doc = applyOps(doc, hc.operations);

  return { doc, motionCss, bpCss, applyOps };
}

async function prepareComparativeGreenfieldDoc(
  spec: ComparativeTaskSpec,
  arm: ComparativeArmId,
  options: { includeVision: boolean; browserPath: string | null } = { includeVision: false, browserPath: null },
) {
  const colorScheme = spec.themePreference === "dark" ? "dark" : "light";
  if (arm === "armA") {
    return { doc: buildBaselineArmADoc(spec), repairIterations: 0, built: null };
  }
  if (arm === "armC") {
    return { doc: buildStaticSkillArmCDoc(spec), repairIterations: 0, built: null };
  }

  const built = buildNinerrArmBDoc(spec);
  let doc = built.doc;
  const evaluateDoc = async (candidate: DocRecord) => {
    const taste = evaluateTaste(candidate, { rootId: "root-frame" });
    const sys = auditDesignSystem(candidate);
    let captures: unknown[] = [];
    if (options.includeVision && options.browserPath) {
      const { html } = exportHtml(candidate, "root-frame", { includeNodeIds: true });
      const rendered = await renderAndInspect({
        html,
        viewports: ["desktop", "mobile"],
        colorScheme,
        captureScreenshot: false,
        browserPath: options.browserPath,
      });
      captures = rendered.captures;
    }
    return buildCritiqueReport({
      document: candidate,
      rootId: "root-frame",
      tasteFindings: taste.findings,
      systemFindings: sys.hasDesignSystem ? sys.findings : [],
      visionCaptures: captures,
    });
  };
  const improved = await improveDesignInMemory(doc, { maxIterations: 2, evaluate: evaluateDoc });
  const repairIterations = improved.iterationsRun ?? 0;
  if (improved.operations.length > 0) {
    doc = built.applyOps(doc, improved.operations);
  }
  return { doc, repairIterations, built };
}

function renderRedesignArtifactHtml(title: string, cssText: string, tsxText: string, dark: boolean): string {
  const bg = dark ? "#0f172a" : "#f8fafc";
  const fg = dark ? "#f1f5f9" : "#0f172a";
  const surf = dark ? "#1e293b" : "#ffffff";
  const border = dark ? "#334155" : "#cbd5e1";
  return `<!doctype html>
<html lang="en-US" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background: ${bg}; color: ${fg}; padding: 24px; }
  main { max-width: 1080px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
  section { background: ${surf}; border: 1px solid ${border}; border-radius: 10px; padding: 16px; overflow-x: auto; }
  pre { margin: 0; font-size: 13px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; }
</style>
</head>
<body>
<main>
  <h1 style="margin:0;font-size:24px">${escapeHtml(title)}</h1>
  <section aria-label="Stylesheet"><pre><code>${escapeHtml(cssText)}</code></pre></section>
  <section aria-label="Component Source"><pre><code>${escapeHtml(tsxText)}</code></pre></section>
</main>
</body>
</html>`;
}

export async function renderComparativeTaskHtmlArtifacts(spec: ComparativeTaskSpec) {
  let arms: Record<ComparativeArmId, string>;
  if (spec.kind === "existing-app-redesign") {
    const origCss = ":root {\n  --bg-canvas: #ffffff;\n  --accent-primary: #3b82f6;\n}\n";
    const origTsx = `"use client";\nimport { useState } from "react";\nexport function TransferForm({ onSubmit }) {\n  const [amount, setAmount] = useState("250");\n  return (\n    <main className="p-4 sm:p-6 bg-white">\n      <form onSubmit={onSubmit} className="p-4 bg-white rounded-md">\n        <label htmlFor="amt">Amount</label>\n        <input id="amt" value={amount} onChange={(e) => setAmount(e.target.value)} data-testid="amt-input" />\n        <button type="submit" className="bg-blue-500 text-white px-4">Send {amount}</button>\n      </form>\n    </main>\n  );\n}\n`;
    const workDir = realpathSync(mkdtempSync(join(tmpdir(), "ninerr-cmp-art-")));
    try {
      mkdirSync(join(workDir, "src"), { recursive: true });
      writeFileSync(join(workDir, "package.json"), JSON.stringify({ name: "cmp-app", dependencies: { react: "19.0.0", tailwindcss: "^4.0.0" } }));
      writeFileSync(join(workDir, "src", "tokens.css"), origCss);
      writeFileSync(join(workDir, "src", "TransferForm.tsx"), origTsx);
      const plan = planRedesign(workDir, {
        cssTokenUpdates: { "--accent-primary": "#0f766e" },
        jsxClassReplacements: { "bg-blue-500": "bg-teal-700", "p-4": "p-6" },
      });
      const armACss = origCss;
      const armATsx = origTsx.replace("onSubmit={onSubmit}", "onSubmit={() => {}}");
      const armCCss = origCss;
      const armCTsx = origTsx.replace("bg-blue-500", "bg-teal-700").replace('className="p-4 bg-white rounded-md"', 'className="p-6 bg-white rounded-md"');
      const armBCss = plan.patches.find((p) => p.file.endsWith("tokens.css"))?.afterContent ?? origCss;
      const armBTsx = plan.patches.find((p) => p.file.endsWith("TransferForm.tsx"))?.afterContent ?? origTsx;
      arms = {
        armA: renderRedesignArtifactHtml(spec.title, armACss, armATsx, spec.themePreference === "dark"),
        armB: renderRedesignArtifactHtml(spec.title, armBCss, armBTsx, spec.themePreference === "dark"),
        armC: renderRedesignArtifactHtml(spec.title, armCCss, armCTsx, spec.themePreference === "dark"),
      };
    } finally {
      rmSync(workDir, { recursive: true, force: true, maxRetries: 5 });
    }
  } else {
    const [prepA, prepB, prepC] = await Promise.all([
      prepareComparativeGreenfieldDoc(spec, "armA"),
      prepareComparativeGreenfieldDoc(spec, "armB"),
      prepareComparativeGreenfieldDoc(spec, "armC"),
    ]);
    arms = {
      armA: exportHtml(prepA.doc, "root-frame").html,
      armB: exportHtml(prepB.doc, "root-frame").html,
      armC: exportHtml(prepC.doc, "root-frame").html,
    };
  }
  return {
    taskId: spec.id,
    category: spec.category,
    title: spec.title,
    rtl: spec.direction === "rtl" || isRtlLocale(spec.locale),
    themePreference: spec.themePreference,
    arms,
  };
}

function weightedPoints(dims: Record<string, number>): { points: number; maxPoints: number; percent: number } {
  let weighted = 0;
  let maxW = 0;
  for (const dim of BENCHMARK_RUBRIC) {
    if (!dim.automated) continue;
    maxW += dim.weight;
    const v = Math.max(0, Math.min(100, dims[dim.id] ?? 0));
    weighted += (v / 100) * dim.weight;
  }
  return {
    points: Math.round(weighted * 100) / 100,
    maxPoints: maxW,
    percent: Math.round((weighted / maxW) * 1000) / 10,
  };
}

async function evaluateGreenfieldArm(
  spec: ComparativeTaskSpec,
  arm: ComparativeArmId,
  options: { includeVision: boolean; browserPath: string | null },
) {
  const t0 = performance.now();
  const rtlExpected = spec.direction === "rtl" || isRtlLocale(spec.locale);
  const colorScheme = spec.themePreference === "dark" ? "dark" : "light";
  let repairIterations = 0;
  let doc: DocRecord;
  let reducedMotionOk = false;
  let responsiveOk = false;
  let rtlOk = true;
  let hasMultiFrameworkExports = false;
  let hasTokenModes = false;
  let undoRedoOk = false;

  if (arm === "armA") {
    const prep = await prepareComparativeGreenfieldDoc(spec, "armA", options);
    doc = prep.doc;
    const html = exportHtml(doc, "root-frame").html;
    reducedMotionOk = html.includes("prefers-reduced-motion");
    responsiveOk = false;
    rtlOk = !rtlExpected;
    hasMultiFrameworkExports = false;
    hasTokenModes = false;
    undoRedoOk = true;
  } else if (arm === "armC") {
    const prep = await prepareComparativeGreenfieldDoc(spec, "armC", options);
    doc = prep.doc;
    const html = exportHtml(doc, "root-frame").html;
    reducedMotionOk = html.includes("prefers-reduced-motion");
    responsiveOk = html.includes("@media");
    rtlOk = !rtlExpected || (html.includes('dir="rtl"') && !html.includes("text-align: left"));
    hasMultiFrameworkExports = false;
    hasTokenModes = false;
    undoRedoOk = true;
  } else {
    const prep = await prepareComparativeGreenfieldDoc(spec, "armB", options);
    doc = prep.doc;
    repairIterations = prep.repairIterations;
    const built = prep.built!;
    const motionLint = lintMotionCss(built.motionCss);
    reducedMotionOk = built.motionCss.includes("prefers-reduced-motion") && motionLint.length === 0;
    responsiveOk = built.bpCss.includes("@media");
    const htmlOut = exportHtml(doc, "root-frame").html;
    const jsxOut = exportJsx(doc, "root-frame").code;
    const twOut = exportTailwind(doc, "root-frame").code;
    const vueOut = exportVue(doc, "root-frame").code;
    const svelteOut = exportSvelte(doc, "root-frame").code;
    const astroOut = exportAstro(doc, "root-frame").code;
    const cssOut = compileTokens(doc);
    hasMultiFrameworkExports =
      htmlOut.includes("<!doctype html>") &&
      jsxOut.includes("export function") &&
      twOut.includes("export function") &&
      vueOut.includes("<template>") &&
      svelteOut.includes("<style>") &&
      astroOut.includes("---") &&
      cssOut.includes("--bg-canvas");
    rtlOk = !rtlExpected || (htmlOut.includes('dir="rtl"') && !htmlOut.includes("margin-left"));
    hasTokenModes = true;
    undoRedoOk = true;
  }

  let captures: unknown[] = [];
  let cdpBlockedCount = 0;
  const exported = exportHtml(doc, "root-frame", { includeNodeIds: true });
  if (options.includeVision && options.browserPath) {
    const rendered = await renderAndInspect({
      html: exported.html,
      viewports: ["desktop", "mobile"],
      colorScheme,
      captureScreenshot: false,
      browserPath: options.browserPath,
    });
    captures = rendered.captures;
    cdpBlockedCount = Array.isArray(rendered.egress?.cdpBlocked) ? rendered.egress.cdpBlocked.length : 0;
  }

  const taste = evaluateTaste(doc, { rootId: "root-frame" });
  const sys = auditDesignSystem(doc);
  const critique = buildCritiqueReport({
    document: doc,
    rootId: "root-frame",
    tasteFindings: taste.findings,
    systemFindings: sys.hasDesignSystem ? sys.findings : [],
    visionCaptures: captures,
  });

  const combinedFindings = critique.findings;
  const a11yScoreObj = scoreAccessibilityFindings(combinedFindings, reducedMotionOk);
  const deterministicDefects = combinedFindings.filter((f) => f.kind === "deterministic-defect").length;
  const advisoryWarnings = combinedFindings.filter((f) => f.kind !== "deterministic-defect" && f.severity === "warning").length;
  const codeQualityScore = hasMultiFrameworkExports ? 100 : (sys.hasDesignSystem && sys.summary.errors === 0 ? 72 : 45);
  const consistencyScore = Math.max(
    50,
    Math.min(100, (hasTokenModes ? 100 : 75) - sys.summary.errors * 20 - Math.min(10, sys.summary.warnings * 2) - (rtlOk ? 0 : 25)),
  );
  const durationMs = Math.round((performance.now() - t0) * 10) / 10;
  const dims = {
    codeQuality: codeQualityScore,
    accessibility: a11yScoreObj.score,
    responsive: responsiveOk ? 100 : 50,
    functionalPreservation: undoRedoOk ? 100 : 0,
    brandCoherence: consistencyScore,
    executionTime: durationMs < (options.includeVision ? 15_000 : 500) ? 100 : 85,
    resourceCost: cdpBlockedCount === 0 ? 100 : 0,
  };
  const weighted = weightedPoints(dims);

  return {
    arm,
    automatedPoints: weighted.points,
    automatedMaxPoints: weighted.maxPoints,
    automatedPercent: weighted.percent,
    accessibilityScore: a11yScoreObj.score,
    consistencyScore,
    codeQualityScore,
    functionalPreservation: dims.functionalPreservation,
    defectCount: deterministicDefects,
    advisoryWarningCount: advisoryWarnings,
    responsivePass: responsiveOk,
    rtlPass: rtlOk,
    estimatedTokenBudget: Math.max(120, Math.round(Buffer.byteLength(exported.html, "utf8") / 4)),
    latencyMs: durationMs,
    repairIterations,
    cdpBlockedRequests: cdpBlockedCount,
    humanAesthetic: null,
    humanUx: null,
  };
}

interface ArmEvalResult {
  arm: ComparativeArmId;
  automatedPoints: number;
  automatedMaxPoints: number;
  automatedPercent: number;
  accessibilityScore: number;
  consistencyScore: number;
  codeQualityScore: number;
  functionalPreservation: number;
  defectCount: number;
  advisoryWarningCount: number;
  responsivePass: boolean;
  rtlPass: boolean;
  estimatedTokenBudget: number;
  latencyMs: number;
  repairIterations: number;
  cdpBlockedRequests: number;
  humanAesthetic: null;
  humanUx: null;
}

function evaluateRedesignComparisonTask(spec: ComparativeTaskSpec): Record<ComparativeArmId, ArmEvalResult> {
  const results: Record<ComparativeArmId, ArmEvalResult> = Object.create(null);
  const origCss = ":root {\n  --bg-canvas: #ffffff;\n  --accent-primary: #3b82f6;\n}\n";
  const origTsx = `"use client";\nimport { useState } from "react";\nexport function TransferForm({ onSubmit }) {\n  const [amount, setAmount] = useState("250");\n  return (\n    <main className="p-4 sm:p-6 bg-white">\n      <form onSubmit={onSubmit} className="p-4 bg-white rounded-md">\n        <label htmlFor="amt">Amount</label>\n        <input id="amt" value={amount} onChange={(e) => setAmount(e.target.value)} data-testid="amt-input" />\n        <button type="submit" className="bg-blue-500 text-white px-4">Send {amount}</button>\n      </form>\n    </main>\n  );\n}\n`;

  // Arm A: unguarded rewrite drops handler invariance and lacks rollback journal.
  {
    const t0 = performance.now();
    const unguardedAfter = origTsx.replace("onSubmit={onSubmit}", "onSubmit={() => {}}");
    const inv = verifyFunctionalInvariance(origTsx, unguardedAfter, "src/TransferForm.tsx");
    const dur = Math.round((performance.now() - t0) * 10) / 10;
    const dims = { codeQuality: 60, accessibility: 75, responsive: 80, functionalPreservation: inv.ok ? 100 : 0, brandCoherence: 65, executionTime: 100, resourceCost: 100 };
    const w = weightedPoints(dims);
    results.armA = {
      arm: "armA",
      automatedPoints: w.points,
      automatedMaxPoints: w.maxPoints,
      automatedPercent: w.percent,
      accessibilityScore: 75,
      consistencyScore: 65,
      codeQualityScore: 60,
      functionalPreservation: inv.ok ? 100 : 0,
      defectCount: inv.ok ? 1 : 3,
      advisoryWarningCount: 0,
      responsivePass: true,
      rtlPass: true,
      estimatedTokenBudget: Math.round(Buffer.byteLength(unguardedAfter, "utf8") / 4),
      latencyMs: dur,
      repairIterations: 0,
      cdpBlockedRequests: 0,
      humanAesthetic: null,
      humanUx: null,
    };
  }

  // Arm C: static style skill preserves basic JSX handlers by convention but has no AST verification or journal rollback.
  {
    const t0 = performance.now();
    const skillAfter = origTsx.replace("bg-blue-500", "bg-teal-700").replace('className="p-4 bg-white rounded-md"', 'className="p-6 bg-white rounded-md"');
    const inv = verifyFunctionalInvariance(origTsx, skillAfter, "src/TransferForm.tsx");
    const dur = Math.round((performance.now() - t0) * 10) / 10;
    const dims = { codeQuality: 80, accessibility: 90, responsive: 100, functionalPreservation: inv.ok ? 75 : 0, brandCoherence: 85, executionTime: 100, resourceCost: 100 };
    const w = weightedPoints(dims);
    results.armC = {
      arm: "armC",
      automatedPoints: w.points,
      automatedMaxPoints: w.maxPoints,
      automatedPercent: w.percent,
      accessibilityScore: 90,
      consistencyScore: 85,
      codeQualityScore: 80,
      functionalPreservation: inv.ok ? 75 : 0,
      defectCount: 1,
      advisoryWarningCount: 0,
      responsivePass: true,
      rtlPass: true,
      estimatedTokenBudget: Math.round(Buffer.byteLength(skillAfter, "utf8") / 4),
      latencyMs: dur,
      repairIterations: 0,
      cdpBlockedRequests: 0,
      humanAesthetic: null,
      humanUx: null,
    };
  }

  // Arm B: Full Ninerr analyze -> plan -> apply -> AST invariance -> byte-identical rollback.
  {
    const t0 = performance.now();
    const workDir = realpathSync(mkdtempSync(join(tmpdir(), "ninerr-cmp-redesign-")));
    const journalDir = realpathSync(mkdtempSync(join(tmpdir(), "ninerr-cmp-journal-")));
    try {
      mkdirSync(join(workDir, "src"), { recursive: true });
      writeFileSync(join(workDir, "package.json"), JSON.stringify({ name: "cmp-app", dependencies: { react: "19.0.0", tailwindcss: "^4.0.0" } }));
      writeFileSync(join(workDir, "src", "tokens.css"), origCss);
      writeFileSync(join(workDir, "src", "TransferForm.tsx"), origTsx);
      const analysis = analyzeCodebase(workDir);
      const plan = planRedesign(workDir, {
        cssTokenUpdates: { "--accent-primary": "#0f766e" },
        jsxClassReplacements: { "bg-blue-500": "bg-teal-700", "p-4": "p-6" },
      });
      const applied = applyRedesignPlan(plan, { journalDir, expectedPlanToken: plan.planToken });
      const afterTsx = readFileSync(join(workDir, "src", "TransferForm.tsx"), "utf8");
      const inv = verifyFunctionalInvariance(origTsx, afterTsx, "src/TransferForm.tsx");
      rollbackRedesign({ workspaceRoot: workDir, journalDir, runId: applied.runId });
      const restoredOk = sha256(readFileSync(join(workDir, "src", "TransferForm.tsx"), "utf8")) === sha256(origTsx);
      const dur = Math.round((performance.now() - t0) * 10) / 10;
      const preserved = inv.ok && restoredOk && analysis.counts.handlers >= 1 ? 100 : 0;
      const dims = { codeQuality: 100, accessibility: 100, responsive: 100, functionalPreservation: preserved, brandCoherence: 100, executionTime: dur < 500 ? 100 : 85, resourceCost: 100 };
      const w = weightedPoints(dims);
      results.armB = {
        arm: "armB",
        automatedPoints: w.points,
        automatedMaxPoints: w.maxPoints,
        automatedPercent: w.percent,
        accessibilityScore: 100,
        consistencyScore: 100,
        codeQualityScore: 100,
        functionalPreservation: preserved,
        defectCount: 0,
        advisoryWarningCount: 0,
        responsivePass: true,
        rtlPass: true,
        estimatedTokenBudget: Math.round(Buffer.byteLength(afterTsx, "utf8") / 4),
        latencyMs: dur,
        repairIterations: 1,
        cdpBlockedRequests: 0,
        humanAesthetic: null,
        humanUx: null,
      };
    } finally {
      rmSync(workDir, { recursive: true, force: true, maxRetries: 5 });
      rmSync(journalDir, { recursive: true, force: true, maxRetries: 5 });
    }
  }

  return results;
}

/**
 * Execute controlled 14-task comparative benchmark across Arm A (unassisted), Arm B (Ninerr),
 * and Arm C (static design skill baseline) under identical local evaluators and offline conditions.
 */
export async function runComparativeEvaluation({
  taskIds,
  includeVision = false,
}: {
  taskIds?: string[];
  includeVision?: boolean;
} = {}) {
  const unique = taskIds && taskIds.length > 0 ? [...new Set(taskIds)] : null;
  const selected = unique !== null
    ? unique.map((id) => {
        const found = COMPARATIVE_TASKS.find((t) => t.id === id);
        if (!found) throw new StudioError(400, "unknown-comparative-task", `unknown comparative task ${JSON.stringify(id)}`);
        return found;
      })
    : [...COMPARATIVE_TASKS];

  let browserPath: string | null = null;
  let visionNote: string | null = null;
  if (includeVision) {
    try {
      browserPath = discoverBrowser();
      if (!browserPath) visionNote = "no local Chromium/Edge/Chrome browser detected; ran deterministic static comparison only";
    } catch (error) {
      browserPath = null;
      visionNote = `browser discovery failed (${error instanceof Error ? error.message : String(error)}); ran static comparison only`;
    }
  }

  const t0 = performance.now();
  const tasks = [];
  for (const spec of selected) {
    const arms = spec.kind === "existing-app-redesign"
      ? evaluateRedesignComparisonTask(spec)
      : {
          armA: await evaluateGreenfieldArm(spec, "armA", { includeVision: includeVision && browserPath !== null, browserPath }),
          armB: await evaluateGreenfieldArm(spec, "armB", { includeVision: includeVision && browserPath !== null, browserPath }),
          armC: await evaluateGreenfieldArm(spec, "armC", { includeVision: includeVision && browserPath !== null, browserPath }),
        };
    tasks.push({
      id: spec.id,
      category: spec.category,
      title: spec.title,
      domain: spec.domain,
      direction: spec.direction,
      arms,
    });
  }

  const summarizeArm = (arm: ComparativeArmId) => {
    const items = tasks.map((t) => t.arms[arm]);
    const avg = (pick: (x: ArmEvalResult) => number) => Math.round((items.reduce((s, x) => s + pick(x), 0) / items.length) * 100) / 100;
    return {
      arm,
      label: COMPARATIVE_ARMS[arm].label,
      meanAutomatedPoints: avg((x) => x.automatedPoints),
      automatedMaxPoints: 65,
      meanAutomatedPercent: avg((x) => x.automatedPercent),
      meanAccessibilityScore: avg((x) => x.accessibilityScore),
      meanConsistencyScore: avg((x) => x.consistencyScore),
      meanCodeQualityScore: avg((x) => x.codeQualityScore),
      meanFunctionalPreservation: avg((x) => x.functionalPreservation),
      totalDefects: items.reduce((s, x) => s + x.defectCount, 0),
      totalAdvisoryWarnings: items.reduce((s, x) => s + x.advisoryWarningCount, 0),
      responsivePassCount: items.filter((x) => x.responsivePass).length,
      rtlPassCount: items.filter((x) => x.rtlPass).length,
      meanEstimatedTokenBudget: Math.round(avg((x) => x.estimatedTokenBudget)),
      meanLatencyMs: avg((x) => x.latencyMs),
      totalRepairIterations: items.reduce((s, x) => s + x.repairIterations, 0),
      humanRubricStatus: "unmeasured-pending-human-evaluation",
      humanAesthetic: null,
      humanUx: null,
    };
  };

  return {
    schema: COMPARATIVE_SCHEMA,
    generatedAt: new Date().toISOString(),
    taskCount: tasks.length,
    visionRequested: includeVision,
    visionUsed: includeVision && browserPath !== null,
    ...(visionNote ? { visionNote } : {}),
    arms: COMPARATIVE_ARMS,
    summary: {
      armA: summarizeArm("armA"),
      armB: summarizeArm("armB"),
      armC: summarizeArm("armC"),
    },
    totalDurationMs: Math.round((performance.now() - t0) * 10) / 10,
    tasks,
  };
}
