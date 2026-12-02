// Ninerr Native Component Library: 48 editable, token-bound, WCAG-AA accessible
// component blueprints across 8 categories. Zero external dependencies, Apache-2.0,
// instantiable into any Ninerr document as reusable component definitions or editable layers.

export const NINERR_COMPONENT_CATEGORIES = Object.freeze([
  "basic",
  "forms",
  "navigation",
  "data-display",
  "interactive",
  "product-compositions",
  "marketing-compositions",
  "advanced",
]);

const BASE_TOKENS = Object.freeze([
  "--bg-canvas",
  "--bg-surface",
  "--bg-subtle",
  "--text-primary",
  "--text-muted",
  "--border-subtle",
  "--accent-primary",
  "--accent-contrast",
  "--status-success",
  "--status-warning",
  "--status-danger",
  "--radius-sm",
  "--radius-md",
  "--radius-lg",
  "--shadow-sm",
  "--shadow-md",
  "--space-2",
  "--space-3",
  "--space-4",
  "--space-6",
  "--font-heading",
  "--font-body",
  "--font-mono",
  "--duration-fast",
  "--ease-out",
]);

function el(tag, name, { text, attributes, style, stylesheet, children } = {}) {
  return Object.freeze({
    type: "element",
    tag,
    name,
    ...(text !== undefined ? { text } : {}),
    ...(attributes ? { attributes: Object.freeze({ ...attributes }) } : {}),
    ...(style ? { style: Object.freeze({ ...style }) } : {}),
    ...(stylesheet ? { stylesheet } : {}),
    children: Object.freeze(children ?? []),
  });
}

function safeHeadingTag(tag, fallback = "h2") {
  const s = typeof tag === "string" ? tag.trim().toLowerCase() : "";
  return /^h[1-6]$/u.test(s) ? s : fallback;
}

function textRunsWithLtr(text, textName = "Text Run") {
  const raw = String(text ?? "");
  const parts = raw.split(/([A-Za-z0-9][A-Za-z0-9_.:/%+-]*(?:\s+[A-Za-z0-9][A-Za-z0-9_.:/%+-]*)*)/u);
  if (parts.length <= 1) return null;
  const children = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (!part) continue;
    if (i % 2 === 1) {
      children.push(el("span", `${textName} LTR`, {
        text: part,
        attributes: { dir: "ltr" },
        style: { "unicode-bidi": "isolate" },
      }));
    } else {
      children.push(el("span", `${textName} Text`, { text: part }));
    }
  }
  return children.length > 0 ? children : null;
}

const INTERACTIVE_STYLESHEET = [
  ".ninerr-interactive:focus-visible { outline: 2px solid var(--accent-primary, #0f766e); outline-offset: 2px; }",
  ".ninerr-interactive { transition: opacity var(--duration-fast, 150ms) var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1)), transform var(--duration-fast, 150ms) var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1)), background-color var(--duration-fast, 150ms) var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1)); }",
  ".ninerr-interactive:active { transform: scale(0.98); }",
  "@media (prefers-reduced-motion: reduce) { .ninerr-interactive { transition-duration: 0.01ms !important; transform: none !important; } }",
].join("\n");

const CARD_STYLE = {
  display: "flex",
  "flex-direction": "column",
  gap: "var(--space-3, 12px)",
  padding: "var(--space-4, 20px)",
  "background-color": "var(--bg-surface, #ffffff)",
  color: "var(--text-primary, #0f172a)",
  border: "1px solid var(--border-subtle, #e2e8f0)",
  "border-radius": "var(--radius-md, 10px)",
  "box-shadow": "var(--shadow-sm, 0 1px 2px rgba(15, 23, 42, 0.06))",
  "font-family": "var(--font-body, Inter, system-ui, sans-serif)",
};

const INPUT_STYLE = {
  height: "40px",
  padding: "0 12px",
  "background-color": "var(--bg-surface, #ffffff)",
  color: "var(--text-primary, #0f172a)",
  border: "1px solid var(--border-subtle, #cbd5e1)",
  "border-radius": "var(--radius-sm, 6px)",
  "font-size": "14px",
  "font-family": "var(--font-body, Inter, system-ui, sans-serif)",
};

const PRIMARY_BTN_STYLE = {
  display: "inline-flex",
  "align-items": "center",
  "justify-content": "center",
  gap: "8px",
  "min-height": "40px",
  padding: "0 16px",
  "background-color": "var(--accent-primary, #0f766e)",
  color: "var(--accent-contrast, #ffffff)",
  border: "1px solid transparent",
  "border-radius": "var(--radius-sm, 6px)",
  "font-size": "14px",
  "font-weight": "600",
  cursor: "pointer",
  "font-family": "var(--font-body, Inter, system-ui, sans-serif)",
};

const SECONDARY_BTN_STYLE = {
  display: "inline-flex",
  "align-items": "center",
  "justify-content": "center",
  gap: "8px",
  "min-height": "40px",
  padding: "0 16px",
  "background-color": "var(--bg-surface, #ffffff)",
  color: "var(--text-primary, #0f172a)",
  border: "1px solid var(--border-subtle, #cbd5e1)",
  "border-radius": "var(--radius-sm, 6px)",
  "font-size": "14px",
  "font-weight": "500",
  cursor: "pointer",
  "font-family": "var(--font-body, Inter, system-ui, sans-serif)",
};

function def(id, name, category, summary, { variants = ["default"], tokens = BASE_TOKENS.slice(0, 8), accessibility, build }) {
  return Object.freeze({
    id,
    name,
    category,
    source: "ninerr",
    license: "Apache-2.0",
    summary,
    variants: Object.freeze([...variants]),
    tokens: Object.freeze([...tokens]),
    accessibility: Object.freeze({ ...accessibility }),
    build,
  });
}

const RAW_COMPONENTS = [
  // ---- 1. BASIC (6) ---------------------------------------------------------
  def("button", "Button", "basic", "Accessible action button with primary, secondary, and ghost variants plus focus-visible and tactile press feedback.", {
    variants: ["primary", "secondary", "ghost", "danger"],
    accessibility: { role: "button", keyboard: "Enter and Space activate", focusVisible: true },
    build: ({ label = "Continue", variant = "primary" } = {}) => {
      const style = variant === "secondary"
        ? SECONDARY_BTN_STYLE
        : variant === "ghost"
          ? { ...SECONDARY_BTN_STYLE, "background-color": "transparent", border: "1px solid transparent" }
          : variant === "danger"
            ? { ...PRIMARY_BTN_STYLE, "background-color": "var(--status-danger, #b91c1c)", color: "#ffffff" }
            : PRIMARY_BTN_STYLE;
      return el("button", "Button", {
        text: label,
        attributes: { type: "button", class: "ninerr-interactive" },
        style,
        stylesheet: INTERACTIVE_STYLESHEET,
      });
    },
  }),
  def("badge", "Badge", "basic", "Compact semantic status label with readable AA contrast.", {
    variants: ["neutral", "accent", "success", "warning", "danger"],
    accessibility: { role: "status", nonColorCue: "Always includes explicit status text" },
    build: ({ label = "Active", variant = "neutral" } = {}) => {
      const tones = {
        neutral: { bg: "var(--bg-subtle, #f1f5f9)", fg: "var(--text-primary, #0f172a)" },
        accent: { bg: "var(--accent-primary, #0f766e)", fg: "var(--accent-contrast, #ffffff)" },
        success: { bg: "#dcfce7", fg: "#166534" },
        warning: { bg: "#fef3c7", fg: "#92400e" },
        danger: { bg: "#fee2e2", fg: "#991b1b" },
      };
      const tone = Object.hasOwn(tones, variant) ? tones[variant] : tones.neutral;
      return el("span", "Badge", {
        text: label,
        style: {
          display: "inline-flex",
          "align-items": "center",
          "align-self": "flex-start",
          width: "fit-content",
          padding: "2px 10px",
          "border-radius": "9999px",
          "background-color": tone.bg,
          color: tone.fg,
          "font-size": "12px",
          "font-weight": "600",
          "line-height": "1.5",
        },
      });
    },
  }),
  def("avatar", "Avatar", "basic", "Accessible initials or profile identity avatar circle.", {
    variants: ["sm", "md", "lg"],
    accessibility: { role: "img", label: "aria-label names the represented person or entity" },
    build: ({ initials = "NR", label = "Team member", variant = "md" } = {}) => {
      const size = variant === "sm" ? "32px" : variant === "lg" ? "52px" : "40px";
      return el("div", "Avatar", {
        text: initials,
        attributes: { role: "img", "aria-label": label },
        style: {
          display: "inline-flex",
          "align-items": "center",
          "justify-content": "center",
          width: size,
          height: size,
          "border-radius": "9999px",
          "background-color": "var(--bg-subtle, #e2e8f0)",
          color: "var(--text-primary, #0f172a)",
          border: "1px solid var(--border-subtle, #cbd5e1)",
          "font-size": variant === "sm" ? "12px" : "14px",
          "font-weight": "600",
        },
      });
    },
  }),
  def("card", "Card", "basic", "Structured content container with subtle hairline border and calm elevation.", {
    variants: ["default", "subtle"],
    accessibility: { landmark: "article", heading: "Configurable h2/h3 title hierarchy" },
    build: ({ title = "Workspace Overview", body = "Monitor active systems, inspect token coverage, and review updates in one place.", variant = "default", headingTag = "h2" } = {}) => el("article", "Card", {
      style: variant === "subtle" ? { ...CARD_STYLE, "background-color": "var(--bg-subtle, #f8fafc)", "box-shadow": "none" } : CARD_STYLE,
      children: [
        el(safeHeadingTag(headingTag, "h2"), "Card Title", { text: title, style: { margin: "0", "font-size": "18px", "font-weight": "600", "line-height": "1.3", "font-family": "var(--font-heading, Inter, system-ui, sans-serif)" } }),
        el("p", "Card Body", { text: body, style: { margin: "0", "font-size": "14px", "line-height": "1.6", color: "var(--text-muted, #475569)" } }),
      ],
    }),
  }),
  def("divider", "Divider", "basic", "Subtle 1px structural separator between content sections.", {
    variants: ["horizontal"],
    accessibility: { role: "separator" },
    build: () => el("hr", "Divider", {
      attributes: { role: "separator" },
      style: { width: "100%", border: "0", "border-top": "1px solid var(--border-subtle, #e2e8f0)", margin: "var(--space-4, 16px) 0" },
    }),
  }),
  def("skeleton", "Skeleton Loader", "basic", "Reduced-motion-safe content loading placeholder.", {
    variants: ["text", "card"],
    accessibility: { ariaBusy: "true", ariaLive: "polite", reducedMotion: true },
    build: ({ label = "Loading content", variant = "card" } = {}) => el("div", "Skeleton", {
      attributes: { role: "status", "aria-busy": "true", "aria-label": label, class: "ninerr-skeleton" },
      style: {
        display: "flex",
        "flex-direction": "column",
        gap: "10px",
        padding: variant === "text" ? "8px 0" : "16px",
        ...(variant === "text" ? {} : { "border-radius": "var(--radius-md, 10px)", border: "1px solid var(--border-subtle, #e2e8f0)" }),
      },
      stylesheet: "@keyframes ninerr-skel { 0%, 100% { opacity: 0.45; } 50% { opacity: 0.85; } }\n.ninerr-skeleton > div { animation: ninerr-skel 1400ms ease-in-out infinite; }\n@media (prefers-reduced-motion: reduce) { .ninerr-skeleton > div { animation: none !important; opacity: 0.7; } }",
      children: variant === "text"
        ? [
          el("div", "Skeleton Line 1", { style: { height: "14px", width: "92%", "border-radius": "4px", "background-color": "var(--bg-subtle, #e2e8f0)" } }),
          el("div", "Skeleton Line 2", { style: { height: "14px", width: "74%", "border-radius": "4px", "background-color": "var(--bg-subtle, #e2e8f0)" } }),
        ]
        : [
          el("div", "Skeleton Title", { style: { height: "18px", width: "45%", "border-radius": "4px", "background-color": "var(--bg-subtle, #e2e8f0)" } }),
          el("div", "Skeleton Line 1", { style: { height: "14px", width: "92%", "border-radius": "4px", "background-color": "var(--bg-subtle, #e2e8f0)" } }),
          el("div", "Skeleton Line 2", { style: { height: "14px", width: "74%", "border-radius": "4px", "background-color": "var(--bg-subtle, #e2e8f0)" } }),
        ],
    }),
  }),

  // ---- 2. FORMS (7) ---------------------------------------------------------
  def("input-field", "Input Field", "forms", "Labeled text input with visible label, helper text, and accessible focus ring.", {
    variants: ["text", "email", "search"],
    accessibility: { labelAssociation: "explicit label for/id", targetHeight: "40px" },
    build: ({ label = "Work email", placeholder = "name@company.com", helper = "We only use this for workspace alerts.", variant = "email", idSuffix = "default" } = {}) => {
      const inputType = ["text", "email", "search"].includes(variant) ? variant : "email";
      const inputId = `field-input-${idSuffix}`;
      return el("div", "Input Field", {
        style: { display: "flex", "flex-direction": "column", gap: "6px", "font-family": "var(--font-body, Inter, system-ui, sans-serif)" },
        children: [
          el("label", "Field Label", { text: label, attributes: { for: inputId }, style: { "font-size": "13px", "font-weight": "600", color: "var(--text-primary, #0f172a)" } }),
          el("input", "Text Input", { attributes: { id: inputId, type: inputType, placeholder, class: "ninerr-interactive" }, style: INPUT_STYLE, stylesheet: INTERACTIVE_STYLESHEET }),
          el("span", "Helper Text", { text: helper, style: { "font-size": "12px", color: "var(--text-muted, #475569)" } }),
        ],
      });
    },
  }),
  def("textarea-field", "Textarea Field", "forms", "Multi-line labeled text area for structured descriptions and notes.", {
    variants: ["default"],
    accessibility: { labelAssociation: "explicit label for/id" },
    build: ({ label = "Project notes", placeholder = "Describe goals, audience, and constraints...", idSuffix = "default" } = {}) => {
      const textareaId = `field-textarea-${idSuffix}`;
      return el("div", "Textarea Field", {
        style: { display: "flex", "flex-direction": "column", gap: "6px" },
        children: [
          el("label", "Textarea Label", { text: label, attributes: { for: textareaId }, style: { "font-size": "13px", "font-weight": "600", color: "var(--text-primary, #0f172a)" } }),
          el("textarea", "Textarea", { attributes: { id: textareaId, rows: "4", placeholder, class: "ninerr-interactive" }, style: { ...INPUT_STYLE, height: "auto", padding: "10px 12px", "line-height": "1.5" }, stylesheet: INTERACTIVE_STYLESHEET }),
        ],
      });
    },
  }),
  def("select-field", "Select Field", "forms", "Native accessible dropdown selector bound to form tokens.", {
    variants: ["default"],
    accessibility: { labelAssociation: "explicit label for/id", keyboard: "Native select keyboard support" },
    build: ({ label = "Environment" } = {}) => el("div", "Select Field", {
      style: { display: "flex", "flex-direction": "column", gap: "6px" },
      children: [
        el("label", "Select Label", { text: label, attributes: { for: "field-select" }, style: { "font-size": "13px", "font-weight": "600", color: "var(--text-primary, #0f172a)" } }),
        el("select", "Select Control", {
          attributes: { id: "field-select", class: "ninerr-interactive" },
          style: INPUT_STYLE,
          stylesheet: INTERACTIVE_STYLESHEET,
          children: [
            el("option", "Option Production", { text: "Production", attributes: { value: "production" } }),
            el("option", "Option Staging", { text: "Staging", attributes: { value: "staging" } }),
            el("option", "Option Local", { text: "Local Development", attributes: { value: "local" } }),
          ],
        }),
      ],
    }),
  }),
  def("checkbox-field", "Checkbox Field", "forms", "Accessible labeled checkbox with generous click area.", {
    variants: ["default"],
    accessibility: { labelAssociation: "wrapping label", targetHeight: "32px" },
    build: ({ label = "Enable weekly design-system drift summaries" } = {}) => el("label", "Checkbox Field", {
      style: { display: "inline-flex", "align-items": "center", gap: "10px", "min-height": "32px", cursor: "pointer", "font-size": "14px", color: "var(--text-primary, #0f172a)" },
      children: [
        el("input", "Checkbox Input", { attributes: { type: "checkbox", class: "ninerr-interactive" }, style: { width: "18px", height: "18px" }, stylesheet: INTERACTIVE_STYLESHEET }),
        el("span", "Checkbox Label", { text: label }),
      ],
    }),
  }),
  def("switch-control", "Switch Control", "forms", "Accessible role=switch boolean toggle control.", {
    variants: ["off", "on"],
    accessibility: { role: "switch", ariaChecked: "explicit true or false", keyboard: "Space toggles" },
    build: ({ label = "Automatic dark mode", variant = "on" } = {}) => {
      const checked = variant === "on";
      return el("div", "Switch Row", {
        style: { display: "flex", "align-items": "center", "justify-content": "space-between", gap: "16px", padding: "8px 0" },
        children: [
          el("span", "Switch Label", { text: label, style: { "font-size": "14px", "font-weight": "500", color: "var(--text-primary, #0f172a)" } }),
          el("button", "Switch Toggle", {
            attributes: { type: "button", role: "switch", "aria-checked": checked ? "true" : "false", "aria-label": label, class: "ninerr-interactive" },
            style: {
              display: "inline-flex",
              "align-items": "center",
              "justify-content": checked ? "flex-end" : "flex-start",
              width: "44px",
              height: "24px",
              padding: "2px",
              "border-radius": "9999px",
              border: "1px solid transparent",
              "background-color": checked ? "var(--accent-primary, #0f766e)" : "var(--border-subtle, #cbd5e1)",
              cursor: "pointer",
            },
            stylesheet: INTERACTIVE_STYLESHEET,
            children: [
              el("span", "Switch Thumb", { style: { width: "18px", height: "18px", "border-radius": "9999px", "background-color": "#ffffff" } }),
            ],
          }),
        ],
      });
    },
  }),
  def("radio-group", "Radio Group", "forms", "Semantic fieldset and legend radio choice group.", {
    variants: ["default"],
    accessibility: { landmark: "fieldset + legend", keyboard: "Arrow keys move selection" },
    build: ({ legend = "Interface density", idSuffix = "default" } = {}) => el("fieldset", "Radio Group", {
      style: { display: "flex", "flex-direction": "column", gap: "8px", border: "1px solid var(--border-subtle, #e2e8f0)", "border-radius": "var(--radius-md, 10px)", padding: "16px" },
      children: [
        el("legend", "Radio Legend", { text: legend, style: { padding: "0 6px", "font-size": "13px", "font-weight": "600", color: "var(--text-primary, #0f172a)" } }),
        ...["Compact", "Balanced", "Spacious"].map((opt, idx) => el("label", `Radio ${opt}`, {
          style: { display: "inline-flex", "align-items": "center", gap: "8px", "min-height": "32px", "font-size": "14px", color: "var(--text-primary, #0f172a)" },
          children: [
            el("input", `Radio Input ${opt}`, { attributes: { type: "radio", name: `density-${idSuffix}`, value: opt.toLowerCase(), ...(idx === 1 ? { checked: "checked" } : {}) }, style: { width: "16px", height: "16px" } }),
            el("span", `Radio Text ${opt}`, { text: opt }),
          ],
        })),
      ],
    }),
  }),
  def("form-section", "Form Section", "forms", "Complete structured form card with fields and clear primary/secondary action footer.", {
    variants: ["default"],
    accessibility: { landmark: "section role=form", actionHierarchy: "Single primary submit button" },
    build: ({ title = "Workspace Profile", fieldLabel = "Workspace name", defaultValue = "Acme Design System", cancelLabel = "Cancel", saveLabel = "Save changes", headingTag = "h2", idSuffix = "default" } = {}) => {
      const wsInputId = `ws-name-${idSuffix}`;
      return el("section", "Form Section", {
        attributes: { role: "form", "aria-label": title },
        style: CARD_STYLE,
        children: [
          el(safeHeadingTag(headingTag, "h2"), "Form Heading", { text: title, style: { margin: "0", "font-size": "18px", "font-weight": "600" } }),
          el("label", "Name Label", { text: fieldLabel, attributes: { for: wsInputId }, style: { "font-size": "13px", "font-weight": "600" } }),
          el("input", "Name Input", { attributes: { id: wsInputId, type: "text", value: defaultValue }, style: INPUT_STYLE }),
          el("div", "Form Actions", {
            style: { display: "flex", "flex-wrap": "wrap", "justify-content": "flex-end", gap: "12px", "margin-top": "8px" },
            children: [
              el("button", "Cancel", { text: cancelLabel, attributes: { type: "button", class: "ninerr-interactive" }, style: SECONDARY_BTN_STYLE }),
              el("button", "Save", { text: saveLabel, attributes: { type: "submit", class: "ninerr-interactive" }, style: PRIMARY_BTN_STYLE }),
            ],
          }),
        ],
      });
    },
  }),

  // ---- 3. NAVIGATION (5) ----------------------------------------------------
  def("navbar", "Navigation Bar", "navigation", "Responsive semantic top header with brand anchor, navigation links, and single primary CTA.", {
    variants: ["default"],
    accessibility: { landmark: "header + nav", ariaLabel: "Primary navigation" },
    build: ({
      brand = "Ninerr",
      links = [
        { label: "Overview", href: "#overview", active: true },
        { label: "Systems", href: "#systems" },
        { label: "Docs", href: "#docs" },
      ],
      ctaLabel = "Get started",
    } = {}) => {
      const navItems = Array.isArray(links) && links.length > 0
        ? links
        : [
            { label: "Overview", href: "#overview", active: true },
            { label: "Systems", href: "#systems" },
            { label: "Docs", href: "#docs" },
          ];
      return el("header", "Navbar", {
        style: {
          display: "flex",
          "flex-wrap": "wrap",
          "align-items": "center",
          "justify-content": "space-between",
          gap: "12px 20px",
          width: "100%",
          padding: "12px 20px",
          "background-color": "var(--bg-surface, #ffffff)",
          border: "1px solid var(--border-subtle, #e2e8f0)",
          "border-radius": "var(--radius-md, 10px)",
          "font-family": "var(--font-body, Inter, system-ui, sans-serif)",
        },
        children: [
          el("a", "Brand Link", {
            text: brand,
            attributes: { href: "#top" },
            style: {
              display: "inline-flex",
              "align-items": "center",
              "min-height": "36px",
              padding: "6px 10px",
              "border-radius": "var(--radius-sm, 6px)",
              "font-size": "16px",
              "font-weight": "700",
              color: "var(--text-primary, #0f172a)",
              "text-decoration": "none",
            },
          }),
          el("nav", "Primary Links", {
            attributes: { "aria-label": "Primary" },
            style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: "6px 12px", "min-width": "0" },
            children: navItems.map((item, idx) => el("a", `Nav Link ${idx + 1}`, {
              text: item.label,
              attributes: { href: item.href ?? `#section-${idx + 1}` },
              style: {
                display: "inline-flex",
                "align-items": "center",
                "min-height": "36px",
                padding: "6px 10px",
                "border-radius": "var(--radius-sm, 6px)",
                "font-size": "14px",
                color: item.active ? "var(--text-primary, #0f172a)" : "var(--text-muted, #475569)",
                "text-decoration": "none",
                "font-weight": item.active ? "600" : "500",
              },
            })),
          }),
          el("button", "Nav CTA", { text: ctaLabel, attributes: { type: "button", class: "ninerr-interactive" }, style: PRIMARY_BTN_STYLE, stylesheet: INTERACTIVE_STYLESHEET }),
        ],
      });
    },
  }),
  def("sidebar-nav", "Sidebar Navigation", "navigation", "Structured vertical application rail with clear active state.", {
    variants: ["default"],
    accessibility: { landmark: "aside + nav", currentPage: "aria-current=page" },
    build: () => el("aside", "Sidebar", {
      style: {
        display: "flex",
        "flex-direction": "column",
        gap: "4px",
        width: "100%",
        "max-width": "240px",
        padding: "16px",
        "background-color": "var(--bg-subtle, #f8fafc)",
        "border-inline-end": "1px solid var(--border-subtle, #e2e8f0)",
      },
      children: [
        el("nav", "Sidebar Links", {
          attributes: { "aria-label": "Workspace navigation" },
          style: { display: "flex", "flex-direction": "column", gap: "4px" },
          children: [
            el("a", "Nav Dashboard", { text: "Dashboard", attributes: { href: "#dashboard", "aria-current": "page" }, style: { padding: "8px 12px", "border-radius": "6px", "background-color": "var(--bg-surface, #ffffff)", color: "var(--text-primary, #0f172a)", "font-size": "14px", "font-weight": "600", "text-decoration": "none", border: "1px solid var(--border-subtle, #e2e8f0)" } }),
            el("a", "Nav Components", { text: "Components", attributes: { href: "#components" }, style: { padding: "8px 12px", "border-radius": "6px", color: "var(--text-muted, #475569)", "font-size": "14px", "text-decoration": "none" } }),
            el("a", "Nav Tokens", { text: "Tokens", attributes: { href: "#tokens" }, style: { padding: "8px 12px", "border-radius": "6px", color: "var(--text-muted, #475569)", "font-size": "14px", "text-decoration": "none" } }),
            el("a", "Nav Settings", { text: "Settings", attributes: { href: "#settings" }, style: { padding: "8px 12px", "border-radius": "6px", color: "var(--text-muted, #475569)", "font-size": "14px", "text-decoration": "none" } }),
          ],
        }),
      ],
    }),
  }),
  def("tabs", "Tabs", "navigation", "Accessible ARIA tablist and tabpanel switcher.", {
    variants: ["underline", "segmented"],
    accessibility: { role: "tablist + tab + tabpanel", ariaSelected: true },
    build: ({ variant = "underline", tabs = ["Overview", "Tokens", "Audit"], activeIndex = 0, panelText = "Overview metrics and current release status." } = {}) => {
      const segmented = variant === "segmented";
      const listStyle = segmented
        ? { display: "flex", "flex-wrap": "wrap", gap: "4px", padding: "4px", "border-radius": "var(--radius-sm, 8px)", "background-color": "var(--bg-subtle, #f1f5f9)", border: "1px solid var(--border-subtle, #e2e8f0)" }
        : { display: "flex", "flex-wrap": "wrap", gap: "4px", "border-bottom": "1px solid var(--border-subtle, #e2e8f0)" };
      const activeStyle = segmented
        ? { "min-height": "40px", padding: "8px 14px", "background-color": "var(--bg-surface, #ffffff)", border: "1px solid var(--border-subtle, #e2e8f0)", "border-radius": "6px", color: "var(--text-primary, #0f172a)", "font-size": "14px", "font-weight": "600", cursor: "pointer" }
        : { "min-height": "40px", padding: "10px 14px", "background-color": "transparent", border: "0", "border-bottom": "2px solid var(--accent-primary, #0f766e)", color: "var(--text-primary, #0f172a)", "font-size": "14px", "font-weight": "600", cursor: "pointer" };
      const idleStyle = { "min-height": "40px", padding: segmented ? "8px 14px" : "10px 14px", "background-color": "transparent", border: "0", color: "var(--text-muted, #475569)", "font-size": "14px", cursor: "pointer" };
      const tabItems = Array.isArray(tabs) && tabs.length > 0 ? tabs : ["Overview", "Tokens", "Audit"];
      const activeIdx = Number.isInteger(activeIndex) && activeIndex >= 0 && activeIndex < tabItems.length ? activeIndex : 0;
      return el("div", "Tabs", {
        style: { display: "flex", "flex-direction": "column", gap: "16px", width: "100%" },
        children: [
          el("div", "Tablist", {
            attributes: { role: "tablist", "aria-label": "View sections" },
            style: listStyle,
            children: tabItems.map((label, idx) => el("button", `Tab ${idx + 1}`, {
              text: String(label),
              attributes: { type: "button", role: "tab", "aria-selected": idx === activeIdx ? "true" : "false", class: "ninerr-interactive" },
              style: idx === activeIdx ? activeStyle : idleStyle,
              stylesheet: INTERACTIVE_STYLESHEET,
            })),
          }),
          el("div", "Tab Panel", { attributes: { role: "tabpanel" }, text: panelText, style: { "font-size": "14px", "line-height": "1.6", color: "var(--text-muted, #475569)" } }),
        ],
      });
    },
  }),
  def("breadcrumbs", "Breadcrumbs", "navigation", "Accessible hierarchical breadcrumb trail.", {
    variants: ["default"],
    accessibility: { landmark: "nav aria-label=Breadcrumb", currentPage: "aria-current=page" },
    build: ({ items = [{ label: "Workspace", href: "#workspace" }, { label: "Design Tokens", current: true }] } = {}) => {
      const crumbs = Array.isArray(items) && items.length > 0
        ? items
        : [{ label: "Workspace", href: "#workspace" }, { label: "Design Tokens", current: true }];
      const olChildren = [];
      crumbs.forEach((crumb, idx) => {
        if (idx > 0) {
          olChildren.push(el("li", `Sep ${idx}`, { text: "/", attributes: { "aria-hidden": "true" }, style: { color: "var(--text-muted, #64748b)", "padding-inline": "2px" } }));
        }
        const isLast = idx === crumbs.length - 1 || crumb.current === true;
        if (isLast) {
          olChildren.push(el("li", `Crumb ${idx + 1}`, {
            text: crumb.label,
            attributes: { "aria-current": "page" },
            style: { color: "var(--text-primary, #0f172a)", "font-weight": "600", padding: "4px 6px" },
          }));
        } else {
          olChildren.push(el("li", `Crumb ${idx + 1}`, {
            children: [
              el("a", `Crumb Link ${idx + 1}`, {
                text: crumb.label,
                attributes: { href: crumb.href ?? "#section" },
                style: {
                  display: "inline-flex",
                  "align-items": "center",
                  "min-height": "32px",
                  padding: "4px 8px",
                  "border-radius": "var(--radius-sm, 6px)",
                  color: "var(--text-muted, #475569)",
                  "text-decoration": "none",
                },
              }),
            ],
          }));
        }
      });
      return el("nav", "Breadcrumbs", {
        attributes: { "aria-label": "Breadcrumb" },
        children: [
          el("ol", "Breadcrumb List", {
            style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: "4px", margin: "0", padding: "0", "list-style": "none", "font-size": "13px" },
            children: olChildren,
          }),
        ],
      });
    },
  }),
  def("pagination", "Pagination", "navigation", "Compact accessible page switcher with previous and next controls.", {
    variants: ["default"],
    accessibility: { landmark: "nav aria-label=Pagination", currentPage: "aria-current=page" },
    build: () => el("nav", "Pagination", {
      attributes: { "aria-label": "Pagination" },
      style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: "8px" },
      children: [
        el("button", "Prev Page", { text: "Previous", attributes: { type: "button", class: "ninerr-interactive" }, style: SECONDARY_BTN_STYLE }),
        el("button", "Page 1", { text: "1", attributes: { type: "button", "aria-current": "page", class: "ninerr-interactive" }, style: PRIMARY_BTN_STYLE }),
        el("button", "Page 2", { text: "2", attributes: { type: "button", class: "ninerr-interactive" }, style: SECONDARY_BTN_STYLE }),
        el("button", "Next Page", { text: "Next", attributes: { type: "button", class: "ninerr-interactive" }, style: SECONDARY_BTN_STYLE }),
      ],
    }),
  }),

  // ---- 4. DATA DISPLAY (5) --------------------------------------------------
  def("kpi-card", "KPI Metric Card", "data-display", "High-signal metric card with tabular numerals and explicit directional delta.", {
    variants: ["default"],
    accessibility: { tabularNums: true, nonColorDelta: "Explicit + or - sign paired with label" },
    build: ({ label = "Monthly Active Teams", value = "14,280", delta = "+12.4% vs last 30d", deltaTone = "success" } = {}) => {
      const deltaColor = deltaTone === "warning"
        ? "var(--status-warning, #b45309)"
        : deltaTone === "neutral"
          ? "var(--text-muted, #475569)"
          : "var(--status-success, #15803d)";
      return el("article", "KPI Card", {
        style: CARD_STYLE,
        children: [
          el("span", "KPI Label", { text: label, style: { "font-size": "13px", "font-weight": "500", color: "var(--text-muted, #475569)" } }),
          el("strong", "KPI Value", { text: value, style: { "font-size": "28px", "font-weight": "700", "line-height": "1.1", "font-variant-numeric": "tabular-nums", color: "var(--text-primary, #0f172a)" } }),
          el("span", "KPI Delta", { text: delta, style: { "font-size": "12px", "font-weight": "600", color: deltaColor } }),
        ],
      });
    },
  }),
  def("data-table", "Data Table", "data-display", "Semantic HTML table with header scope, tabular figures, and crisp row dividers.", {
    variants: ["default"],
    accessibility: { tableHeaders: "th scope=col", tabularNums: true },
    build: ({
      columns = ["Service", "Status", "P95 Latency"],
      rows = [
        ["Design Engine", "Healthy", "18 ms"],
        ["Token Compiler", "Healthy", "6 ms"],
      ],
    } = {}) => {
      const cols = Array.isArray(columns) && columns.length >= 2 ? columns : ["Service", "Status", "P95 Latency"];
      const rowList = Array.isArray(rows) && rows.length > 0 ? rows : [["API Gateway", "Healthy", "18 ms"]];
      return el("div", "Table Wrapper", {
        style: { width: "100%", "overflow-x": "auto", border: "1px solid var(--border-subtle, #e2e8f0)", "border-radius": "var(--radius-md, 10px)", "background-color": "var(--bg-surface, #ffffff)" },
        children: [
          el("table", "Data Table", {
            style: { width: "100%", "border-collapse": "collapse", "font-size": "14px", "text-align": "start" },
            children: [
              el("thead", "Table Head", {
                style: { "background-color": "var(--bg-subtle, #f8fafc)", "border-bottom": "1px solid var(--border-subtle, #e2e8f0)" },
                children: [
                  el("tr", "Head Row", {
                    children: cols.map((col, idx) => el("th", `Col ${idx + 1}`, {
                      text: String(col),
                      attributes: { scope: "col" },
                      style: {
                        padding: "12px 16px",
                        "font-weight": "600",
                        "text-align": idx === cols.length - 1 ? "end" : "start",
                        color: "var(--text-muted, #475569)",
                      },
                    })),
                  }),
                ],
              }),
              el("tbody", "Table Body", {
                children: rowList.map((row, rIdx) => el("tr", `Row ${rIdx + 1}`, {
                  style: rIdx < rowList.length - 1 ? { "border-bottom": "1px solid var(--border-subtle, #e2e8f0)" } : undefined,
                  children: cols.map((_, cIdx) => {
                    const val = Array.isArray(row) ? String(row[cIdx] ?? "") : "";
                    const isStatusCol = cIdx === 1 && /^(?:Healthy|Active|Ready|Paid|Low Risk|Optimal)/iu.test(val);
                    const isNumericEnd = cIdx === cols.length - 1;
                    return el("td", `Cell ${rIdx + 1}-${cIdx + 1}`, {
                      text: val,
                      style: {
                        padding: "12px 16px",
                        ...(cIdx === 0 ? { "font-weight": "500" } : {}),
                        ...(isStatusCol ? { color: "var(--status-success, #15803d)", "font-weight": "600" } : {}),
                        ...(isNumericEnd ? { "text-align": "end", "font-variant-numeric": "tabular-nums" } : {}),
                      },
                    });
                  }),
                })),
              }),
            ],
          }),
        ],
      });
    },
  }),
  def("metric-strip", "Metric Strip", "data-display", "Horizontal multi-metric summary row separated by clean hairlines.", {
    variants: ["default"],
    accessibility: { tabularNums: true },
    build: ({
      label = "Key metrics",
      metrics = [
        { label: "Contrast Pass", value: "100%" },
        { label: "Token Coverage", value: "96%" },
        { label: "Components", value: "48" },
      ],
    } = {}) => {
      const items = Array.isArray(metrics) && metrics.length > 0
        ? metrics
        : [{ label: "Contrast Pass", value: "100%" }, { label: "Token Coverage", value: "96%" }, { label: "Components", value: "48" }];
      return el("section", "Metric Strip", {
        attributes: { "aria-label": label },
        style: { display: "grid", "grid-template-columns": "repeat(auto-fit, minmax(min(100%, 160px), 1fr))", gap: "16px", width: "100%", padding: "20px", "background-color": "var(--bg-surface, #ffffff)", border: "1px solid var(--border-subtle, #e2e8f0)", "border-radius": "var(--radius-md, 10px)" },
        children: items.map((m, idx) => el("div", `Stat ${idx + 1}`, {
          children: [
            el("div", `Label ${idx + 1}`, { text: m.label, style: { "font-size": "12px", color: "var(--text-muted, #475569)" } }),
            el("div", `Val ${idx + 1}`, { text: m.value, style: { "font-size": "24px", "font-weight": "700", "font-variant-numeric": "tabular-nums", color: "var(--text-primary, #0f172a)" } }),
          ],
        })),
      });
    },
  }),
  def("timeline-list", "Timeline List", "data-display", "Chronological audit or activity feed using semantic ordered lists.", {
    variants: ["default"],
    accessibility: { landmark: "ol semantic list" },
    build: () => el("ol", "Timeline", {
      style: { display: "flex", "flex-direction": "column", gap: "16px", margin: "0", padding: "0", "padding-inline-start": "16px", "border-inline-start": "2px solid var(--border-subtle, #e2e8f0)", "list-style": "none" },
      children: [
        el("li", "Event 1", { children: [el("strong", "E1 Title", { text: "Design brief updated", style: { display: "block", "font-size": "14px" } }), el("span", "E1 Meta", { text: "2 minutes ago - Architecture team", style: { "font-size": "12px", color: "var(--text-muted, #475569)" } })] }),
        el("li", "Event 2", { children: [el("strong", "E2 Title", { text: "Dark mode tokens verified", style: { display: "block", "font-size": "14px" } }), el("span", "E2 Meta", { text: "14 minutes ago - WCAG AA passed", style: { "font-size": "12px", color: "var(--text-muted, #475569)" } })] }),
      ],
    }),
  }),
  def("empty-state", "Empty State", "data-display", "Helpful, calm empty state guiding users directly to the next meaningful action.", {
    variants: ["default"],
    accessibility: { heading: "h2 heading + clear action button" },
    build: ({ title = "No projects yet", description = "Create your first design system or import an existing frontend component to get started.", cta = "Create project", headingTag = "h2" } = {}) => el("section", "Empty State", {
      style: { ...CARD_STYLE, "align-items": "center", "text-align": "center", padding: "40px 24px" },
      children: [
        el(safeHeadingTag(headingTag, "h2"), "Empty Title", { text: title, style: { margin: "0", "font-size": "18px", "font-weight": "600" } }),
        el("p", "Empty Copy", { text: description, style: { margin: "0", "max-width": "420px", "font-size": "14px", "line-height": "1.6", color: "var(--text-muted, #475569)" } }),
        el("button", "Empty Action", { text: cta, attributes: { type: "button", class: "ninerr-interactive" }, style: PRIMARY_BTN_STYLE, stylesheet: INTERACTIVE_STYLESHEET }),
      ],
    }),
  }),

  // ---- 5. INTERACTIVE (5) ---------------------------------------------------
  def("dialog-modal", "Dialog Modal", "interactive", "Accessible modal dialog with aria-modal, clear title, and explicit confirm/cancel actions.", {
    variants: ["default", "destructive"],
    accessibility: { role: "dialog", ariaModal: "true", ariaLabelledby: "dialog-title-<instance>" },
    build: ({ title = "Publish token updates", body = "Apply 12 semantic token changes across light and dark modes?", variant = "default", idSuffix = "default" } = {}) => {
      const titleId = `dialog-title-${idSuffix}`;
      return el("section", "Dialog Modal", {
        attributes: { role: "dialog", "aria-modal": "true", "aria-labelledby": titleId },
        style: { ...CARD_STYLE, "max-width": "460px", "box-shadow": "var(--shadow-md, 0 8px 24px rgba(15, 23, 42, 0.12))", "border-radius": "var(--radius-lg, 14px)" },
        children: [
          el("h2", "Dialog Title", { text: title, attributes: { id: titleId }, style: { margin: "0", "font-size": "18px", "font-weight": "600" } }),
          el("p", "Dialog Body", { text: body, style: { margin: "0", "font-size": "14px", "line-height": "1.6", color: "var(--text-muted, #475569)" } }),
          el("div", "Dialog Actions", {
            style: { display: "flex", "justify-content": "flex-end", gap: "10px", "margin-top": "8px" },
            children: [
              el("button", "Dialog Cancel", { text: "Cancel", attributes: { type: "button" }, style: SECONDARY_BTN_STYLE }),
              el("button", "Dialog Confirm", {
                text: variant === "destructive" ? "Delete" : "Confirm",
                attributes: { type: "button", class: "ninerr-interactive" },
                style: variant === "destructive" ? { ...PRIMARY_BTN_STYLE, "background-color": "var(--status-danger, #b91c1c)", color: "#ffffff" } : PRIMARY_BTN_STYLE,
              }),
            ],
          }),
        ],
      });
    },
  }),
  def("drawer-sheet", "Drawer Sheet", "interactive", "Slide-over inspection drawer with header, scrollable body, and close control.", {
    variants: ["right"],
    accessibility: { role: "dialog", ariaModal: "true", closeLabel: "aria-label=Close drawer" },
    build: ({ title = "Layer Inspector", body = "Inspect tokens, spacing, and accessibility attributes for the selected node.", headingTag = "h2" } = {}) => el("aside", "Drawer Sheet", {
      attributes: { role: "dialog", "aria-modal": "true", "aria-label": title },
      style: { display: "flex", "flex-direction": "column", gap: "16px", width: "100%", "max-width": "360px", padding: "20px", "background-color": "var(--bg-surface, #ffffff)", "border-inline-start": "1px solid var(--border-subtle, #e2e8f0)", "box-shadow": "var(--shadow-md, 0 8px 24px rgba(15, 23, 42, 0.12))" },
      children: [
        el("div", "Drawer Header", {
          style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", "justify-content": "space-between", gap: "12px" },
          children: [
            el(safeHeadingTag(headingTag, "h2"), "Drawer Title", { text: title, style: { margin: "0", "font-size": "16px", "font-weight": "600" } }),
            el("button", "Drawer Close", { text: "Close", attributes: { type: "button", "aria-label": "Close drawer", class: "ninerr-interactive" }, style: SECONDARY_BTN_STYLE }),
          ],
        }),
        el("p", "Drawer Content", { text: body, style: { margin: "0", "font-size": "14px", color: "var(--text-muted, #475569)" } }),
      ],
    }),
  }),
  def("dropdown-menu", "Dropdown Menu", "interactive", "Accessible menu panel with explicit menuitem roles.", {
    variants: ["default"],
    accessibility: { role: "menu + menuitem", keyboard: "Arrow keys navigate items" },
    build: () => el("div", "Dropdown Menu", {
      attributes: { role: "menu", "aria-label": "Layer actions" },
      style: { display: "flex", "flex-direction": "column", gap: "2px", width: "100%", "max-width": "220px", padding: "6px", "background-color": "var(--bg-surface, #ffffff)", border: "1px solid var(--border-subtle, #e2e8f0)", "border-radius": "var(--radius-md, 10px)", "box-shadow": "var(--shadow-md, 0 8px 24px rgba(15, 23, 42, 0.1))" },
      children: [
        el("button", "Item Duplicate", { text: "Duplicate layer", attributes: { type: "button", role: "menuitem", class: "ninerr-interactive" }, style: { "text-align": "start", padding: "8px 10px", border: "0", "border-radius": "6px", "background-color": "transparent", color: "var(--text-primary, #0f172a)", "font-size": "13px", cursor: "pointer" } }),
        el("button", "Item Export", { text: "Export TSX", attributes: { type: "button", role: "menuitem", class: "ninerr-interactive" }, style: { "text-align": "start", padding: "8px 10px", border: "0", "border-radius": "6px", "background-color": "transparent", color: "var(--text-primary, #0f172a)", "font-size": "13px", cursor: "pointer" } }),
        el("button", "Item Delete", { text: "Delete layer", attributes: { type: "button", role: "menuitem", class: "ninerr-interactive" }, style: { "text-align": "start", padding: "8px 10px", border: "0", "border-radius": "6px", "background-color": "transparent", color: "var(--status-danger, #b91c1c)", "font-size": "13px", cursor: "pointer" } }),
      ],
    }),
  }),
  def("toast-alert", "Toast Notification", "interactive", "Non-blocking status notification banner using polite live region semantics.", {
    variants: ["info", "success", "danger"],
    accessibility: { role: "status", ariaLive: "polite" },
    build: ({ title = "Changes saved", message = "All design tokens synced cleanly across light and dark modes.", dismissLabel = "Dismiss", variant = "info" } = {}) => {
      const borderByVariant = {
        info: "var(--accent-primary, #0f766e)",
        success: "var(--status-success, #166534)",
        danger: "var(--status-danger, #b91c1c)",
      };
      const accent = Object.hasOwn(borderByVariant, variant) ? borderByVariant[variant] : borderByVariant.info;
      return el("div", "Toast Alert", {
        attributes: { role: variant === "danger" ? "alert" : "status", "aria-live": variant === "danger" ? "assertive" : "polite" },
        style: { ...CARD_STYLE, "flex-direction": "row", "flex-wrap": "wrap", "align-items": "center", "justify-content": "space-between", gap: "12px", padding: "12px 16px", width: "100%", "max-width": "560px", "border-inline-start": `4px solid ${accent}`, "box-shadow": "var(--shadow-md, 0 8px 24px rgba(15, 23, 42, 0.1))" },
        children: [
          el("div", "Toast Body", {
            style: { display: "flex", "flex-direction": "column", gap: "2px", "min-width": "0", flex: "1 1 200px" },
            children: [
              el("strong", "Toast Title", { text: title, style: { "font-size": "14px", color: "var(--text-primary, #0f172a)" } }),
              el("span", "Toast Message", { text: message, style: { "font-size": "13px", color: "var(--text-muted, #475569)" } }),
            ],
          }),
          el("button", "Toast Dismiss", { text: dismissLabel, attributes: { type: "button", class: "ninerr-interactive" }, style: SECONDARY_BTN_STYLE }),
        ],
      });
    },
  }),
  def("command-bar", "Command Palette", "interactive", "Keyboard-first command palette with instant zero-latency search and action list.", {
    variants: ["default"],
    accessibility: { role: "dialog", keyboard: "Instant filter with zero opening lag" },
    build: ({
      placeholder = "Search commands, tokens, or components...",
      commands = ["Audit accessibility and contrast", "Switch theme mode to Dark"],
    } = {}) => {
      const items = Array.isArray(commands) && commands.length > 0
        ? commands
        : ["Audit accessibility and contrast", "Switch theme mode to Dark"];
      return el("section", "Command Bar", {
        attributes: { role: "dialog", "aria-label": "Command palette" },
        style: { ...CARD_STYLE, padding: "0", overflow: "hidden", width: "100%", "max-width": "560px", "box-shadow": "var(--shadow-md, 0 10px 30px rgba(15, 23, 42, 0.14))" },
        children: [
          el("input", "Command Input", { attributes: { type: "search", placeholder, "aria-label": "Search commands", class: "ninerr-interactive" }, style: { width: "100%", height: "46px", padding: "0 16px", border: "0", "border-bottom": "1px solid var(--border-subtle, #e2e8f0)", "background-color": "var(--bg-surface, #ffffff)", color: "var(--text-primary, #0f172a)", "font-size": "14px" } }),
          el("div", "Command Results", {
            attributes: { role: "listbox", "aria-label": "Commands" },
            style: { display: "flex", "flex-direction": "column", padding: "8px", gap: "2px" },
            children: items.map((cmd, idx) => el("div", `Cmd ${idx + 1}`, {
              text: String(cmd),
              attributes: { role: "option", "aria-selected": idx === 0 ? "true" : "false" },
              style: {
                padding: "10px 12px",
                "border-radius": "6px",
                ...(idx === 0 ? { "background-color": "var(--bg-subtle, #f1f5f9)", "font-weight": "600" } : { "font-weight": "500" }),
                color: "var(--text-primary, #0f172a)",
                "font-size": "14px",
              },
            })),
          }),
        ],
      });
    },
  }),

  // ---- 6. PRODUCT COMPOSITIONS (4) ------------------------------------------
  def("auth-card", "Authentication Card", "product-compositions", "Clean, trustworthy sign-in form with accessible labels and single decisive submit.", {
    variants: ["sign-in"],
    accessibility: { landmark: "form", labels: "Explicit email and password labels" },
    build: ({ product = "Ninerr Workspace", subtitle = "Enter your work email and password to continue.", emailLabel = "Email", emailPlaceholder = "you@company.com", passwordLabel = "Password", submitLabel = "Sign in", headingTag = "h1", idSuffix = "default" } = {}) => {
      const emailId = `auth-email-${idSuffix}`;
      const passwordId = `auth-password-${idSuffix}`;
      return el("section", "Auth Card", {
        style: { ...CARD_STYLE, width: "100%", "max-width": "420px", padding: "24px" },
        children: [
          el(safeHeadingTag(headingTag, "h1"), "Auth Title", { text: `Sign in to ${product}`, style: { margin: "0", "font-size": "22px", "font-weight": "700", "line-height": "1.2" } }),
          el("p", "Auth Subtitle", { text: subtitle, style: { margin: "0", "font-size": "14px", color: "var(--text-muted, #475569)" } }),
          el("label", "Email Label", { text: emailLabel, attributes: { for: emailId }, style: { "font-size": "13px", "font-weight": "600" } }),
          el("input", "Email Input", { attributes: { id: emailId, type: "email", placeholder: emailPlaceholder, class: "ninerr-interactive" }, style: INPUT_STYLE }),
          el("label", "Password Label", { text: passwordLabel, attributes: { for: passwordId }, style: { "font-size": "13px", "font-weight": "600" } }),
          el("input", "Password Input", { attributes: { id: passwordId, type: "password", class: "ninerr-interactive" }, style: INPUT_STYLE }),
          el("button", "Auth Submit", { text: submitLabel, attributes: { type: "submit", class: "ninerr-interactive" }, style: { ...PRIMARY_BTN_STYLE, width: "100%", "margin-top": "6px" } }),
        ],
      });
    },
  }),
  def("settings-panel", "Settings Panel", "product-compositions", "Structured preferences panel grouping toggles and clear save confirmation.", {
    variants: ["default"],
    accessibility: { heading: "h2 + descriptive helper copy" },
    build: ({ title = "Design Assurance Preferences", intro = "Configure local accessibility gates and motion preferences for this project.", prefLabel = "Enforce WCAG AA contrast checks", toggleLabel = "Enabled" } = {}) => el("section", "Settings Panel", {
      style: CARD_STYLE,
      children: [
        el("h2", "Settings Heading", { text: title, style: { margin: "0", "font-size": "20px", "font-weight": "600" } }),
        el("p", "Settings Intro", { text: intro, style: { margin: "0", "font-size": "14px", color: "var(--text-muted, #475569)" } }),
        el("div", "Pref Row 1", {
          style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", "justify-content": "space-between", gap: "12px", padding: "12px 0", "border-top": "1px solid var(--border-subtle, #e2e8f0)" },
          children: [
            el("span", "Pref 1 Label", { text: prefLabel, style: { "font-size": "14px", "font-weight": "500" } }),
            el("button", "Pref 1 Toggle", { text: toggleLabel, attributes: { type: "button", role: "switch", "aria-checked": "true", class: "ninerr-interactive" }, style: PRIMARY_BTN_STYLE }),
          ],
        }),
      ],
    }),
  }),
  def("dashboard-shell", "Dashboard Shell", "product-compositions", "Complete application workspace frame with rail, top bar, KPI strip, and main data region.", {
    variants: ["default"],
    accessibility: { landmarks: "aside + header + main region" },
    build: ({ title = "Operations Overview" } = {}) => el("div", "Dashboard Shell", {
      style: { display: "flex", "flex-wrap": "wrap", "min-height": "540px", width: "100%", "background-color": "var(--bg-canvas, #f8fafc)", color: "var(--text-primary, #0f172a)", "font-family": "var(--font-body, Inter, system-ui, sans-serif)" },
      children: [
        el("aside", "Shell Rail", {
          style: { flex: "1 1 200px", "min-width": "0", padding: "20px 16px", "background-color": "var(--bg-surface, #ffffff)", "border-inline-end": "1px solid var(--border-subtle, #e2e8f0)", display: "flex", "flex-direction": "column", gap: "8px" },
          children: [
            el("strong", "Workspace Title", { text: "Studio", style: { "font-size": "15px", "margin-bottom": "12px" } }),
            el("a", "Rail Overview", { text: "Overview", attributes: { href: "#overview", "aria-current": "page" }, style: { padding: "8px 10px", "border-radius": "6px", "background-color": "var(--bg-subtle, #f1f5f9)", color: "var(--text-primary, #0f172a)", "font-size": "14px", "font-weight": "600", "text-decoration": "none" } }),
            el("a", "Rail Systems", { text: "Design Systems", attributes: { href: "#systems" }, style: { padding: "8px 10px", color: "var(--text-muted, #475569)", "font-size": "14px", "text-decoration": "none" } }),
          ],
        }),
        el("div", "Shell Main", {
          attributes: { role: "region", "aria-label": title },
          style: { flex: "999 1 320px", "min-width": "0", display: "flex", "flex-direction": "column", gap: "20px", padding: "24px" },
          children: [
            el("header", "Shell Header", {
              style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", "justify-content": "space-between", gap: "12px" },
              children: [
                el("h1", "Page Title", { text: title, style: { margin: "0", "font-size": "24px", "font-weight": "700" } }),
                el("button", "New Action", { text: "New release", attributes: { type: "button", class: "ninerr-interactive" }, style: PRIMARY_BTN_STYLE }),
              ],
            }),
            el("section", "KPI Row", {
              style: { display: "grid", "grid-template-columns": "repeat(auto-fit, minmax(min(100%, 160px), 1fr))", gap: "16px" },
              children: [
                el("article", "Shell KPI 1", { style: CARD_STYLE, children: [el("span", "K1 Label", { text: "Active Projects", style: { "font-size": "12px", color: "var(--text-muted, #475569)" } }), el("strong", "K1 Val", { text: "24", style: { "font-size": "24px", "font-variant-numeric": "tabular-nums" } })] }),
                el("article", "Shell KPI 2", { style: CARD_STYLE, children: [el("span", "K2 Label", { text: "WCAG Pass Rate", style: { "font-size": "12px", color: "var(--text-muted, #475569)" } }), el("strong", "K2 Val", { text: "99.4%", style: { "font-size": "24px", "font-variant-numeric": "tabular-nums" } })] }),
                el("article", "Shell KPI 3", { style: CARD_STYLE, children: [el("span", "K3 Label", { text: "Token Drift", style: { "font-size": "12px", color: "var(--text-muted, #475569)" } }), el("strong", "K3 Val", { text: "0", style: { "font-size": "24px", "font-variant-numeric": "tabular-nums" } })] }),
              ],
            }),
          ],
        }),
      ],
    }),
  }),
  def("billing-plan-row", "Billing Plan Row", "product-compositions", "Horizontal subscription summary row with tabular price and manage action.", {
    variants: ["default"],
    accessibility: { tabularNums: true },
    build: () => el("div", "Billing Row", {
      style: { ...CARD_STYLE, "flex-direction": "row", "flex-wrap": "wrap", "align-items": "center", "justify-content": "space-between", gap: "16px" },
      children: [
        el("div", "Plan Info", {
          style: { display: "flex", "flex-direction": "column", gap: "4px", "min-width": "0", flex: "1 1 220px" },
          children: [
            el("strong", "Plan Name", { text: "Open Source Local Core", style: { "font-size": "16px" } }),
            el("span", "Plan Desc", { text: "Unlimited local projects, MCP tools, and offline design audits.", style: { "font-size": "13px", color: "var(--text-muted, #475569)" } }),
          ],
        }),
        el("div", "Plan Right", {
          style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: "16px" },
          children: [
            el("strong", "Plan Price", { text: "$0 / mo", style: { "font-size": "18px", "font-variant-numeric": "tabular-nums" } }),
            el("button", "Manage Plan", { text: "View license", attributes: { type: "button", class: "ninerr-interactive" }, style: SECONDARY_BTN_STYLE }),
          ],
        }),
      ],
    }),
  }),

  // ---- 7. MARKETING COMPOSITIONS (5) ----------------------------------------
  def("hero-section", "Hero Section", "marketing-compositions", "High-conviction product hero with crisp typography hierarchy, restrained subcopy, and clear CTA pair.", {
    variants: ["centered", "split"],
    accessibility: { heading: "Single h1 display headline", contrast: "WCAG AA+" },
    build: ({ eyebrow = "LOCAL-FIRST DESIGN INTELLIGENCE", headline = "Design everything AI builds.", subcopy = "The local-first design intelligence layer that gives every coding agent real design systems, craft critique, and visual verification.", primaryCta = "Get started", secondaryCta = "Read documentation", variant = "split", headingTag = "h1" } = {}) => {
      const centered = variant === "centered";
      return el("section", "Hero Section", {
        style: {
          display: "flex",
          "flex-direction": "column",
          "align-items": centered ? "center" : "flex-start",
          "text-align": centered ? "center" : "start",
          gap: "20px",
          width: "100%",
          padding: "36px 24px",
          "max-width": "960px",
          "background-color": "var(--bg-canvas, #f8fafc)",
          color: "var(--text-primary, #0f172a)",
        },
        children: [
          el("span", "Hero Eyebrow", { text: eyebrow, style: { "font-size": "12px", "font-weight": "700", "letter-spacing": "0.08em", color: "var(--accent-primary, #0f766e)" } }),
          el(safeHeadingTag(headingTag, "h1"), "Hero Headline", { text: headline, style: { margin: "0", "font-size": "36px", "font-weight": "700", "line-height": "1.12", "letter-spacing": "-0.025em", "font-family": "var(--font-heading, Inter, system-ui, sans-serif)" } }),
          el("p", "Hero Subcopy", { text: subcopy, style: { margin: "0", "max-width": "620px", "font-size": "17px", "line-height": "1.6", color: "var(--text-muted, #475569)" } }),
          el("div", "Hero Actions", {
            style: { display: "flex", "flex-wrap": "wrap", gap: "12px", "margin-top": "8px", "justify-content": centered ? "center" : "flex-start" },
            children: [
              el("button", "Hero Primary CTA", { text: primaryCta, attributes: { type: "button", class: "ninerr-interactive" }, style: PRIMARY_BTN_STYLE, stylesheet: INTERACTIVE_STYLESHEET }),
              el("button", "Hero Secondary CTA", { text: secondaryCta, attributes: { type: "button", class: "ninerr-interactive" }, style: SECONDARY_BTN_STYLE, stylesheet: INTERACTIVE_STYLESHEET }),
            ],
          }),
        ],
      });
    },
  }),
  def("feature-grid", "Asymmetric Feature Showcase", "marketing-compositions", "Editorial lead-plus-supporting feature composition avoiding monotonous identical card grids.", {
    variants: ["asymmetric"],
    accessibility: { heading: "h2 section + h3 items" },
    build: ({
      lead = {
        title: "Real Browser Visual Verification",
        copy: "Capture deterministic multi-viewport screenshots, computed WCAG contrast, overflow, and clipping telemetry locally with zero network egress.",
      },
      items = [
        { title: "Atomic Design Tokens", copy: "Light, dark, and high-contrast modes compiled cleanly with W3C DTCG import and export." },
        { title: "Safe Existing-App Redesign", copy: "Upgrade visual craft while AST invariance gates protect every handler and business rule." },
      ],
      leadHeadingTag = "h2",
      itemHeadingTag = "h3",
    } = {}) => {
      const subItems = Array.isArray(items) && items.length > 0
        ? items
        : [
            { title: "Atomic Design Tokens", copy: "Light, dark, and high-contrast modes compiled cleanly." },
            { title: "Safe Refactoring", copy: "Upgrade visual craft while protecting functional behavior." },
          ];
      return el("section", "Feature Showcase", {
        style: { display: "flex", "flex-wrap": "wrap", gap: "20px", width: "100%", padding: "0" },
        children: [
          el("article", "Lead Feature", {
            style: { ...CARD_STYLE, padding: "24px", flex: "1.4 1 300px", "min-width": "0" },
            children: [
              el(safeHeadingTag(leadHeadingTag, "h2"), "Lead Feature Title", { text: lead.title, style: { margin: "0", "font-size": "22px", "font-weight": "700", "font-family": "var(--font-heading, Inter, system-ui, sans-serif)" } }),
              el("p", "Lead Feature Copy", { text: lead.copy, style: { margin: "0", "font-size": "15px", "line-height": "1.6", color: "var(--text-muted, #475569)" } }),
            ],
          }),
          el("div", "Supporting Stack", {
            style: { display: "flex", "flex-direction": "column", gap: "16px", flex: "1 1 240px", "min-width": "0" },
            children: subItems.map((item, idx) => el("article", `Sub Feature ${idx + 1}`, {
              style: CARD_STYLE,
              children: [
                el(safeHeadingTag(itemHeadingTag, "h3"), `Sub ${idx + 1} Title`, { text: item.title, style: { margin: "0", "font-size": "16px", "font-weight": "600", "font-family": "var(--font-heading, Inter, system-ui, sans-serif)" } }),
                el("p", `Sub ${idx + 1} Copy`, { text: item.copy, style: { margin: "0", "font-size": "14px", "line-height": "1.55", color: "var(--text-muted, #475569)" } }),
              ],
            })),
          }),
        ],
      });
    },
  }),
  def("pricing-tiers", "Pricing Tiers", "marketing-compositions", "Clear two-tier comparison with tabular pricing and one highlighted recommended plan.", {
    variants: ["two-tier"],
    accessibility: { tabularNums: true, heading: "h2 tier names" },
    build: ({
      headingTag = "h2",
      tiers = [
        { name: "Local Core", price: "$0", copy: "Full Apache-2.0 engine, CLI, MCP server, and local design checks forever.", cta: "Install locally", featured: false },
        { name: "Team System", price: "BYO Models", copy: "Connect any coding agent or model provider while keeping every design artifact inside Git.", cta: "Connect agent", featured: true },
      ],
    } = {}) => {
      const list = Array.isArray(tiers) && tiers.length >= 2
        ? tiers
        : [
            { name: "Standard", price: "$0", copy: "Core capabilities with local verification.", cta: "Select", featured: false },
            { name: "Pro", price: "$24 / mo", copy: "Expanded capacity and team controls.", cta: "Choose Pro", featured: true },
          ];
      return el("section", "Pricing Tiers", {
        style: { display: "grid", "grid-template-columns": "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: "20px", width: "100%", padding: "0" },
        children: list.map((tier, idx) => el("article", `Tier ${idx + 1}`, {
          style: tier.featured ? { ...CARD_STYLE, border: "2px solid var(--accent-primary, #0f766e)" } : CARD_STYLE,
          children: [
            el(safeHeadingTag(headingTag, "h2"), `Tier ${idx + 1} Name`, { text: tier.name, style: { margin: "0", "font-size": "18px", "font-weight": "600", "font-family": "var(--font-heading, Inter, system-ui, sans-serif)" } }),
            el("strong", `Tier ${idx + 1} Price`, { text: tier.price, style: { "font-size": "32px", "font-weight": "700", "font-variant-numeric": "tabular-nums" } }),
            el("p", `Tier ${idx + 1} Copy`, { text: tier.copy, style: { margin: "0", "font-size": "14px", "line-height": "1.55", color: "var(--text-muted, #475569)" } }),
            el("button", `Tier ${idx + 1} CTA`, { text: tier.cta, attributes: { type: "button", class: "ninerr-interactive" }, style: tier.featured ? PRIMARY_BTN_STYLE : SECONDARY_BTN_STYLE, stylesheet: INTERACTIVE_STYLESHEET }),
          ],
        })),
      });
    },
  }),
  def("testimonial-strip", "Testimonial Quote", "marketing-compositions", "Editorial blockquote with attributed author and role.", {
    variants: ["editorial"],
    accessibility: { landmark: "figure + blockquote + figcaption" },
    build: () => el("figure", "Testimonial", {
      style: { ...CARD_STYLE, margin: "0", padding: "28px", "border-inline-start": "3px solid var(--accent-primary, #0f766e)" },
      children: [
        el("blockquote", "Quote Text", { text: "Ninerr turned our coding agents from guessing CSS values into shipping accessible, token-consistent interfaces on the first pass.", style: { margin: "0", "font-size": "18px", "line-height": "1.55", "font-weight": "500" } }),
        el("figcaption", "Quote Author", { text: "Maya Chen - Staff Design Engineer", style: { "font-size": "13px", color: "var(--text-muted, #475569)" } }),
      ],
    }),
  }),
  def("cta-banner", "CTA Banner", "marketing-compositions", "Focused high-contrast call-to-action closing band.", {
    variants: ["default"],
    accessibility: { heading: "h2 + single decisive action" },
    build: ({ heading = "Give your coding agent real design judgment.", text = "Works locally with Codex, Claude Code, OpenCode, Cursor, and Gemini CLI.", ctaLabel = "Get started", headingTag = "h2" } = {}) => el("section", "CTA Banner", {
      style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", "justify-content": "space-between", gap: "20px", width: "100%", padding: "24px", "background-color": "var(--bg-subtle, #f1f5f9)", border: "1px solid var(--border-subtle, #e2e8f0)", "border-radius": "var(--radius-lg, 14px)" },
      children: [
        el("div", "CTA Copy", {
          style: { display: "flex", "flex-direction": "column", gap: "6px", "min-width": "0", flex: "1 1 260px" },
          children: [
            el(safeHeadingTag(headingTag, "h2"), "CTA Heading", { text: heading, style: { margin: "0", "font-size": "22px", "font-weight": "700", "font-family": "var(--font-heading, Inter, system-ui, sans-serif)" } }),
            el("p", "CTA Text", { text, style: { margin: "0", "font-size": "14px", color: "var(--text-muted, #475569)" } }),
          ],
        }),
        el("button", "CTA Button", { text: ctaLabel, attributes: { type: "button", class: "ninerr-interactive" }, style: PRIMARY_BTN_STYLE, stylesheet: INTERACTIVE_STYLESHEET }),
      ],
    }),
  }),

  // ---- 8. ADVANCED (4) ------------------------------------------------------
  def("kanban-column", "Kanban Column", "advanced", "Structured workflow column with count header and scannable task items.", {
    variants: ["default"],
    accessibility: { landmark: "section + h2 + task cards" },
    build: ({ title = "In Review", count = "2", headingTag = "h2" } = {}) => el("section", "Kanban Column", {
      style: { display: "flex", "flex-direction": "column", gap: "12px", width: "100%", "max-width": "300px", padding: "14px", "background-color": "var(--bg-subtle, #f8fafc)", border: "1px solid var(--border-subtle, #e2e8f0)", "border-radius": "var(--radius-md, 10px)" },
      children: [
        el("header", "Column Header", {
          style: { display: "flex", "align-items": "center", "justify-content": "space-between", gap: "8px" },
          children: [
            el(safeHeadingTag(headingTag, "h2"), "Column Title", { text: title, style: { margin: "0", "font-size": "14px", "font-weight": "600" } }),
            el("span", "Column Count", { text: count, style: { "font-size": "12px", "font-weight": "600", color: "var(--text-muted, #475569)", "font-variant-numeric": "tabular-nums" } }),
          ],
        }),
        el("article", "Task Card 1", { style: { ...CARD_STYLE, padding: "14px", gap: "6px" }, children: [el("strong", "T1 Title", { text: "Verify mobile 375px header", style: { "font-size": "14px" } }), el("span", "T1 Meta", { text: "Accessibility - Priority High", style: { "font-size": "12px", color: "var(--text-muted, #475569)" } })] }),
        el("article", "Task Card 2", { style: { ...CARD_STYLE, padding: "14px", gap: "6px" }, children: [el("strong", "T2 Title", { text: "Export W3C DTCG dark tokens", style: { "font-size": "14px" } }), el("span", "T2 Meta", { text: "Design System - Ready", style: { "font-size": "12px", color: "var(--text-muted, #475569)" } })] }),
      ],
    }),
  }),
  def("filter-toolbar", "Filter Toolbar", "advanced", "Compact operational search and filter toolbar for data views.", {
    variants: ["default"],
    accessibility: { role: "search", labels: "Accessible search and sort controls" },
    build: ({ searchPlaceholder = "Filter by name or metric...", sortLabel = "Sort: Recent", exportLabel = "Export" } = {}) => el("div", "Filter Toolbar", {
      attributes: { role: "search", "aria-label": "Filter items" },
      style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", "justify-content": "space-between", gap: "10px", width: "100%", padding: "12px 16px", "background-color": "var(--bg-surface, #ffffff)", border: "1px solid var(--border-subtle, #e2e8f0)", "border-radius": "var(--radius-md, 10px)" },
      children: [
        el("input", "Filter Input", { attributes: { type: "search", placeholder: searchPlaceholder, "aria-label": searchPlaceholder, class: "ninerr-interactive" }, style: { ...INPUT_STYLE, flex: "1 1 180px", "min-width": "180px" } }),
        el("button", "Sort Button", { text: sortLabel, attributes: { type: "button", class: "ninerr-interactive" }, style: SECONDARY_BTN_STYLE }),
        el("button", "Export Button", { text: exportLabel, attributes: { type: "button", class: "ninerr-interactive" }, style: PRIMARY_BTN_STYLE }),
      ],
    }),
  }),
  def("split-detail-pane", "Master-Detail Split Pane", "advanced", "Two-pane master-detail workspace avoiding repetitive card grids for operational lists.", {
    variants: ["default"],
    accessibility: { landmarks: "nav list + article detail" },
    build: ({
      items = [
        { label: "Primary Surface Palette", active: true },
        { label: "Typography Scale", active: false },
      ],
      heading = "Primary Surface Palette",
      summary = "All canvas, surface, and muted tokens meet WCAG AA contrast across light, dark, and high-contrast modes.",
      headingTag = "h2",
    } = {}) => {
      const list = Array.isArray(items) && items.length > 0
        ? items
        : [{ label: "Overview", active: true }, { label: "Reference", active: false }];
      return el("div", "Split Detail Pane", {
        style: { display: "flex", "flex-wrap": "wrap", width: "100%", border: "1px solid var(--border-subtle, #e2e8f0)", "border-radius": "var(--radius-md, 10px)", overflow: "hidden", "background-color": "var(--bg-surface, #ffffff)" },
        children: [
          el("nav", "Master List", {
            attributes: { "aria-label": "Sections" },
            style: { flex: "1 1 220px", "min-width": "0", display: "flex", "flex-direction": "column", "border-inline-end": "1px solid var(--border-subtle, #e2e8f0)", "background-color": "var(--bg-subtle, #f8fafc)" },
            children: list.map((item, idx) => {
              const active = item.active === true || (idx === 0 && !list.some((x) => x.active));
              return el("button", `Master Item ${idx + 1}`, {
                text: item.label,
                attributes: { type: "button", ...(active ? { "aria-current": "true" } : {}), class: "ninerr-interactive" },
                style: {
                  "text-align": "start",
                  "min-height": "44px",
                  padding: "12px 16px",
                  border: "0",
                  "border-bottom": "1px solid var(--border-subtle, #e2e8f0)",
                  "background-color": active ? "var(--bg-surface, #ffffff)" : "transparent",
                  color: active ? "var(--text-primary, #0f172a)" : "var(--text-muted, #475569)",
                  "font-weight": active ? "600" : "500",
                  "font-size": "14px",
                  cursor: "pointer",
                },
                stylesheet: INTERACTIVE_STYLESHEET,
              });
            }),
          }),
          el("article", "Detail Body", {
            style: { flex: "999 1 280px", "min-width": "0", padding: "24px", display: "flex", "flex-direction": "column", gap: "10px" },
            children: [
              el(safeHeadingTag(headingTag, "h2"), "Detail Heading", { text: heading, style: { margin: "0", "font-size": "18px", "font-weight": "600", color: "var(--text-primary, #0f172a)", "font-family": "var(--font-heading, Inter, system-ui, sans-serif)" } }),
              el("p", "Detail Summary", { text: summary, style: { margin: "0", "font-size": "14px", "line-height": "1.6", color: "var(--text-muted, #475569)" } }),
            ],
          }),
        ],
      });
    },
  }),
  def("chart-card", "Chart Card", "advanced", "Accessible data visualization card pairing SVG bar graphic with readable legend and summary.", {
    variants: ["bar"],
    accessibility: { svgLabel: "aria-label on svg", legend: "Textual metric summary alongside graphic" },
    build: ({ title = "Weekly Throughput", period = "Last 5 weeks", ariaLabel = "Weekly throughput rising from 42 to 94 across 5 weeks", headingTag = "h2" } = {}) => el("article", "Chart Card", {
      style: CARD_STYLE,
      children: [
        el("header", "Chart Header", {
          style: { display: "flex", "flex-wrap": "wrap", "align-items": "baseline", "justify-content": "space-between", gap: "8px" },
          children: [
            el(safeHeadingTag(headingTag, "h2"), "Chart Title", { text: title, style: { margin: "0", "font-size": "16px", "font-weight": "600", "font-family": "var(--font-heading, Inter, system-ui, sans-serif)" } }),
            el("span", "Chart Period", { text: period, style: { "font-size": "12px", color: "var(--text-muted, #475569)" } }),
          ],
        }),
        el("svg", "Bar Chart SVG", {
          attributes: { viewBox: "0 0 320 120", "aria-label": ariaLabel },
          style: { width: "100%", height: "120px" },
          children: [
            el("rect", "Bar 1", { attributes: { x: "16", y: "68", width: "40", height: "44", rx: "4", fill: "var(--text-muted, #64748b)" } }),
            el("rect", "Bar 2", { attributes: { x: "76", y: "52", width: "40", height: "60", rx: "4", fill: "var(--text-muted, #64748b)" } }),
            el("rect", "Bar 3", { attributes: { x: "136", y: "44", width: "40", height: "68", rx: "4", fill: "var(--text-muted, #64748b)" } }),
            el("rect", "Bar 4", { attributes: { x: "196", y: "28", width: "40", height: "84", rx: "4", fill: "var(--text-muted, #64748b)" } }),
            el("rect", "Bar 5", { attributes: { x: "256", y: "14", width: "40", height: "98", rx: "4", fill: "var(--accent-primary, #0f766e)" } }),
          ],
        }),
      ],
    }),
  }),

  // ---- 9. AI WORKSPACE, ACCESSIBLE CONTROLS & RTL SHELL (+7 -> 48 TOTAL) -----
  def("chat-thread", "AI Chat Thread", "data-display", "Accessible AI conversation transcript separating user turns, assistant responses, and live status.", {
    variants: ["default"],
    accessibility: { role: "log", liveRegion: "aria-live polite", landmarks: "article turns" },
    build: ({
      rtl = false,
      ariaLabel,
      userLabel,
      userText,
      assistantAriaLabel,
      assistantLabel,
      assistantText,
    } = {}) => {
      const isRtl = rtl === true;
      const uText = userText ?? (isRtl
        ? "راجع حالة التشغيل ومؤشرات الاستجابة في بيئة الإنتاج الحالية."
        : "Audit the checkout contrast tokens for light and dark themes.");
      const aText = assistantText ?? (isRtl
        ? "تم التحقق من مؤشرات الأداء وبلغ معدل الاستقرار 99.4% بزمن استجابة SLA 18ms دون أعطال."
        : "Verified 24 tokens across light and dark modes; --text-muted passes 4.6:1.");
      const uRuns = isRtl ? textRunsWithLtr(uText, "User Copy") : null;
      const aRuns = isRtl ? textRunsWithLtr(aText, "Assistant Copy") : null;
      return el("section", "AI Chat Thread", {
        attributes: { role: "log", "aria-live": "polite", "aria-label": ariaLabel ?? (isRtl ? "محادثة المساعد الذكي" : "Assistant conversation"), ...(isRtl ? { dir: "rtl" } : {}) },
        style: { ...CARD_STYLE, gap: "14px", ...(isRtl ? { "letter-spacing": "0px", "text-align": "start" } : {}) },
        children: [
          el("article", "User Message", {
            attributes: { "aria-label": userLabel ?? (isRtl ? "رسالة المستخدم" : "User prompt") },
            style: { "align-self": "flex-end", "max-width": "85%", padding: "12px 16px", "background-color": "var(--bg-subtle, #f1f5f9)", color: "var(--text-primary, #0f172a)", "border-radius": "var(--radius-md, 10px)", "font-size": "14px", "line-height": "1.6", ...(isRtl ? { "letter-spacing": "0px", "text-align": "start" } : {}) },
            children: [el("p", "User Copy", { ...(uRuns ? { children: uRuns } : { text: uText }), style: { margin: "0" } })],
          }),
          el("article", "Assistant Message", {
            attributes: { "aria-label": assistantAriaLabel ?? (isRtl ? "رد المساعد" : "Assistant reply") },
            style: { "align-self": "flex-start", "max-width": "90%", padding: "12px 16px", "background-color": "var(--bg-canvas, #ffffff)", border: "1px solid var(--border-subtle, #e2e8f0)", "border-radius": "var(--radius-md, 10px)", display: "flex", "flex-direction": "column", gap: "8px", ...(isRtl ? { "letter-spacing": "0px", "text-align": "start" } : {}) },
            children: [
              el("strong", "Assistant Label", { text: assistantLabel ?? (isRtl ? "مساعد العمليات الذكي" : "Design Assistant"), style: { "font-size": "12px", color: "var(--text-muted, #475569)" } }),
              el("p", "Assistant Copy", { ...(aRuns ? { children: aRuns } : { text: aText }), style: { margin: "0", "font-size": "14px", "line-height": "1.6", color: "var(--text-primary, #0f172a)" } }),
            ],
          }),
        ],
      });
    },
  }),
  def("prompt-composer", "Prompt Composer", "forms", "Accessible multiline AI prompt bar with labelled textarea, model selector, and explicit send button.", {
    variants: ["default"],
    accessibility: { label: "Explicit label[for] bound to textarea", button: "Labeled Send action" },
    build: ({
      rtl = false,
      ariaLabel,
      label,
      placeholder,
      hint,
      attachLabel,
      sendLabel,
      idSuffix = "default",
    } = {}) => {
      const isRtl = rtl === true;
      const inputId = `ninerr-prompt-${idSuffix}`;
      const hintText = hint ?? (isRtl ? "اضغط Shift+Enter لسطر جديد" : "Shift+Enter for new line");
      const hintRuns = isRtl ? textRunsWithLtr(hintText, "Composer Hint") : null;
      return el("section", "Prompt Composer", {
        attributes: { role: "region", "aria-label": ariaLabel ?? (isRtl ? "محرر الأوامر الذكي" : "Prompt composer"), ...(isRtl ? { dir: "rtl" } : {}) },
        style: { ...CARD_STYLE, ...(isRtl ? { "letter-spacing": "0px", "text-align": "start" } : {}) },
        children: [
          el("label", "Composer Label", { text: label ?? (isRtl ? "تعليمات التنفيذ" : "Prompt instruction"), attributes: { for: inputId }, style: { "font-size": "13px", "font-weight": "600", color: "var(--text-primary, #0f172a)" } }),
          el("textarea", "Prompt Textarea", { attributes: { id: inputId, name: "prompt", rows: "3", placeholder: placeholder ?? (isRtl ? "صف التحليل أو التعديل المطلوب تنفيذه..." : "Describe the UI change or design brief..."), class: "ninerr-interactive" }, style: { ...INPUT_STYLE, height: "auto", "min-height": "84px", padding: "10px 12px", "line-height": "1.6", ...(isRtl ? { "letter-spacing": "0px", "text-align": "start" } : {}) } }),
          el("div", "Composer Actions", {
            style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", "justify-content": "space-between", gap: "12px" },
            children: [
              el("span", "Hint Copy", { ...(hintRuns ? { children: hintRuns } : { text: hintText }), style: { "font-size": "12px", color: "var(--text-muted, #475569)" } }),
              el("div", "Composer Buttons", {
                style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: "8px" },
                children: [
                  el("button", "Attach Reference Button", { text: attachLabel ?? (isRtl ? "إرفاق سياق" : "Attach context"), attributes: { type: "button", class: "ninerr-interactive" }, style: { ...SECONDARY_BTN_STYLE, "min-height": "44px" }, stylesheet: INTERACTIVE_STYLESHEET }),
                  el("button", "Send Prompt Button", { text: sendLabel ?? (isRtl ? "تشغيل الأمر" : "Run"), attributes: { type: "button", class: "ninerr-interactive" }, style: { ...PRIMARY_BTN_STYLE, "min-height": "44px" }, stylesheet: INTERACTIVE_STYLESHEET }),
                ],
              }),
            ],
          }),
        ],
      });
    },
  }),
  def("tool-call-card", "AI Tool Call Card", "interactive", "Transparent agent tool-execution card showing status, command parameters, and explicit human approval actions.", {
    variants: ["default"],
    accessibility: { buttons: "Explicit Approve and Cancel buttons with >=40px height", statusText: "Non-color text badge" },
    build: ({ toolName = "apply_redesign", statusLabel = "Awaiting confirmation", payload = "{\"tier\": \"css-tokens\", \"dryRun\": false}", declineLabel = "Decline", approveLabel = "Approve" } = {}) => el("article", "Tool Call Card", {
      attributes: { "aria-label": `Tool call ${toolName}` },
      style: { ...CARD_STYLE, gap: "10px" },
      children: [
        el("header", "Tool Header", {
          style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", "justify-content": "space-between", gap: "12px" },
          children: [
            el("strong", "Tool Name", { text: toolName, style: { "font-family": "var(--font-mono, ui-monospace, monospace)", "font-size": "14px", color: "var(--text-primary, #0f172a)" } }),
            el("span", "Tool Status", { text: statusLabel, style: { padding: "4px 12px", "border-radius": "999px", "font-size": "12px", "font-weight": "600", "background-color": "#fef3c7", color: "#92400e" } }),
          ],
        }),
        el("pre", "Tool Payload", {
          style: { margin: "0", padding: "10px 12px", "background-color": "var(--bg-subtle, #f1f5f9)", color: "var(--text-primary, #0f172a)", "border-radius": "var(--radius-sm, 6px)", "font-size": "12px", "overflow-x": "auto" },
          children: [el("code", "Tool Args", { text: payload })],
        }),
        el("div", "Tool Action Row", {
          style: { display: "flex", "flex-wrap": "wrap", "justify-content": "flex-end", gap: "8px" },
          children: [
            el("button", "Decline Tool", { text: declineLabel, attributes: { type: "button", class: "ninerr-interactive" }, style: SECONDARY_BTN_STYLE, stylesheet: INTERACTIVE_STYLESHEET }),
            el("button", "Approve Tool", { text: approveLabel, attributes: { type: "button", class: "ninerr-interactive" }, style: PRIMARY_BTN_STYLE, stylesheet: INTERACTIVE_STYLESHEET }),
          ],
        }),
      ],
    }),
  }),
  def("stepper", "Progress Stepper", "navigation", "Ordered horizontal workflow indicator marking completed, current, and upcoming stages.", {
    variants: ["default"],
    accessibility: { landmark: "nav[aria-label] + ordered list", currentStep: "aria-current=step" },
    build: ({
      ariaLabel = "Workflow progress",
      steps = [
        { label: "1. Workspace Profile (Done)", status: "done" },
        { label: "2. Team Permissions", status: "current" },
        { label: "3. Launch", status: "upcoming" },
      ],
    } = {}) => {
      const list = Array.isArray(steps) && steps.length > 0
        ? steps
        : [
            { label: "1. Setup (Done)", status: "done" },
            { label: "2. Verification", status: "current" },
            { label: "3. Ready", status: "upcoming" },
          ];
      return el("nav", "Stepper Navigation", {
        attributes: { "aria-label": ariaLabel },
        style: { ...CARD_STYLE, padding: "14px 18px" },
        children: [
          el("ol", "Step List", {
            style: { margin: "0", padding: "0", "list-style": "none", display: "flex", "align-items": "center", gap: "16px", "flex-wrap": "wrap" },
            children: list.map((step, idx) => {
              const color = step.status === "done"
                ? "var(--status-success, #166534)"
                : step.status === "current"
                  ? "var(--accent-primary, #0f766e)"
                  : "var(--text-muted, #475569)";
              return el("li", `Step ${idx + 1}`, {
                text: step.label,
                attributes: step.status === "current" ? { "aria-current": "step" } : undefined,
                style: { "font-size": "13px", "font-weight": step.status === "current" ? "700" : "500", color },
              });
            }),
          }),
        ],
      });
    },
  }),
  def("slide-over-drawer", "Slide-Over Drawer", "advanced", "Accessible modal drawer with labeled heading, scrollable summary, close trigger, and logical start border.", {
    variants: ["default"],
    accessibility: { role: "dialog + aria-modal=true + aria-labelledby", closeButton: "Explicit Close button" },
    build: ({ title = "Inspector Details", body = "Edit layer properties, spacing tokens, and accessibility labels safely with full transaction undo.", closeLabel = "Close", headingTag = "h2", idSuffix = "default" } = {}) => {
      const titleId = `ninerr-drawer-${idSuffix}-title`;
      return el("aside", "Slide-Over Drawer", {
        attributes: { role: "dialog", "aria-modal": "true", "aria-labelledby": titleId },
        style: { ...CARD_STYLE, width: "100%", "max-width": "380px", "border-inline-start": "1px solid var(--border-subtle, #e2e8f0)", "box-shadow": "var(--shadow-md, 0 8px 24px rgba(15, 23, 42, 0.08))" },
        children: [
          el("header", "Drawer Header", {
            style: { display: "flex", "flex-wrap": "wrap", "align-items": "center", "justify-content": "space-between", gap: "12px" },
            children: [
              el(safeHeadingTag(headingTag, "h2"), "Drawer Title", { text: title, attributes: { id: titleId }, style: { margin: "0", "font-size": "18px", "font-weight": "600" } }),
              el("button", "Drawer Close Button", { text: closeLabel, attributes: { type: "button", class: "ninerr-interactive" }, style: SECONDARY_BTN_STYLE, stylesheet: INTERACTIVE_STYLESHEET }),
            ],
          }),
          el("p", "Drawer Copy", { text: body, style: { margin: "0", "font-size": "14px", "line-height": "1.55", color: "var(--text-muted, #475569)" } }),
        ],
      });
    },
  }),
  def("combobox", "Accessible Combobox", "forms", "Searchable combobox pairing labelled input[role=combobox] with semantic role=listbox options.", {
    variants: ["default"],
    accessibility: { role: "combobox + aria-controls + listbox options", label: "Visible label[for]" },
    build: ({ label = "Framework target", placeholder = "Select target...", options = ["React TSX", "Vue 3 SFC"], idSuffix = "default" } = {}) => {
      const inputId = `ninerr-combo-${idSuffix}-input`;
      const listId = `ninerr-combo-${idSuffix}-list`;
      const opts = Array.isArray(options) && options.length > 0 ? options : ["Option A", "Option B"];
      return el("div", "Combobox Field", {
        style: { ...CARD_STYLE, gap: "8px", width: "100%", "max-width": "340px" },
        children: [
          el("label", "Combobox Label", { text: label, attributes: { for: inputId }, style: { "font-size": "13px", "font-weight": "600" } }),
          el("input", "Combobox Input", {
            attributes: { id: inputId, type: "text", role: "combobox", "aria-expanded": "false", "aria-controls": listId, placeholder, class: "ninerr-interactive" },
            style: INPUT_STYLE,
          }),
          el("ul", "Combobox Listbox", {
            attributes: { id: listId, role: "listbox", "aria-label": label },
            style: { margin: "0", padding: "4px", "list-style": "none", border: "1px solid var(--border-subtle, #e2e8f0)", "border-radius": "var(--radius-sm, 6px)" },
            children: opts.map((opt, idx) => el("li", `Option ${idx + 1}`, {
              text: String(opt),
              attributes: { role: "option", "aria-selected": idx === 0 ? "true" : "false" },
              style: {
                padding: "8px 10px",
                "font-size": "14px",
                ...(idx === 0 ? { "background-color": "var(--bg-subtle, #f1f5f9)", "font-weight": "600" } : {}),
                "border-radius": "4px",
              },
            })),
          }),
        ],
      });
    },
  }),
  def("rtl-app-shell", "Arabic RTL App Shell", "product-compositions", "Bidi-safe RTL workspace shell using strictly CSS logical properties, zero Arabic letter-spacing, and dir=ltr isolated data spans.", {
    variants: ["default"],
    accessibility: { dir: "dir=rtl lang=ar + logical CSS properties", bidi: "dir=ltr isolation on mixed metrics" },
    build: ({
      title = "لوحة التحكم الذكية",
      navItems = ["المشاريع", "الرموز التصميمية"],
      heading = "نظرة عامة على النظام",
      summary = "حالة التباين اللوني والتخطيط متوافقة بالكامل مع معايير الوصول العربية:",
      statusBadge = "WCAG AA 100%",
    } = {}) => {
      const navs = Array.isArray(navItems) && navItems.length > 0 ? navItems : ["الرئيسية", "التقارير"];
      return el("section", "RTL App Shell", {
        attributes: { dir: "rtl", lang: "ar", "aria-label": title },
        style: {
          display: "flex",
          "flex-wrap": "wrap",
          width: "100%",
          "background-color": "var(--bg-canvas, #ffffff)",
          color: "var(--text-primary, #0f172a)",
          border: "1px solid var(--border-subtle, #e2e8f0)",
          "border-radius": "var(--radius-lg, 14px)",
          overflow: "hidden",
          "font-family": "'IBM Plex Sans Arabic', 'Noto Sans Arabic', 'Cairo', system-ui, sans-serif",
          "letter-spacing": "0px",
        },
        children: [
          el("nav", "RTL Side Rail", {
            attributes: { "aria-label": "التنقل الرئيسي" },
            style: {
              flex: "1 1 220px",
              "min-width": "0",
              display: "flex",
              "flex-direction": "column",
              gap: "8px",
              "padding-inline": "16px",
              "padding-block": "20px",
              "border-inline-end": "1px solid var(--border-subtle, #e2e8f0)",
              "background-color": "var(--bg-subtle, #f8fafc)",
            },
            children: [
              el("strong", "RTL Brand", { text: title, style: { "font-size": "16px", "text-align": "start", "letter-spacing": "0px" } }),
              ...navs.map((navLabel, idx) => el("button", `RTL Nav ${idx + 1}`, {
                text: String(navLabel),
                attributes: { type: "button", class: "ninerr-interactive", ...(idx === 0 ? { "aria-current": "page" } : {}) },
                style: { ...(idx === 0 ? PRIMARY_BTN_STYLE : SECONDARY_BTN_STYLE), "justify-content": "flex-start", "letter-spacing": "0px" },
                stylesheet: INTERACTIVE_STYLESHEET,
              })),
            ],
          }),
          el("div", "RTL Content Pane", {
            attributes: { role: "region", "aria-label": heading },
            style: { flex: "999 1 300px", "min-width": "0", display: "flex", "flex-direction": "column", gap: "16px", "padding-inline": "24px", "padding-block": "20px", "text-align": "start" },
            children: [
              el("h2", "RTL Heading", { text: heading, style: { margin: "0", "font-size": "22px", "font-weight": "700", "letter-spacing": "0px", "font-family": "var(--font-heading, 'Cairo', system-ui, sans-serif)" } }),
              el("p", "RTL Summary", {
                style: { margin: "0", "font-size": "15px", "line-height": "1.6", color: "var(--text-muted, #475569)", "letter-spacing": "0px" },
                children: [
                  el("span", "RTL Summary Copy", { text: `${summary} ` }),
                  el("span", "Bidi Isolated Status", {
                    text: statusBadge,
                    attributes: { dir: "ltr" },
                    style: { "unicode-bidi": "isolate", "font-weight": "600", color: "var(--text-primary, #0f172a)" },
                  }),
                ],
              }),
            ],
          }),
        ],
      });
    },
  }),
];

export const NINERR_COMPONENTS = Object.freeze(RAW_COMPONENTS);
const COMPONENT_MAP = new Map(NINERR_COMPONENTS.map((entry) => [entry.id, entry]));

/** Search Ninerr's 48 native editable components by keyword and/or category. */
export function searchNinerrComponents({ query = "", category = "" } = {}) {
  const q = typeof query === "string" ? query.trim().toLowerCase() : "";
  const cat = typeof category === "string" ? category.trim().toLowerCase() : "";
  return NINERR_COMPONENTS.filter((entry) => {
    if (cat && entry.category !== cat) return false;
    if (!q) return true;
    return entry.id.includes(q)
      || entry.name.toLowerCase().includes(q)
      || entry.category.includes(q)
      || entry.summary.toLowerCase().includes(q);
  }).map(({ build: _build, ...meta }) => meta);
}

/** Retrieve metadata for one native Ninerr component by id, or null. */
export function getNinerrComponent(id) {
  if (typeof id !== "string") return null;
  const entry = COMPONENT_MAP.get(id.trim().toLowerCase());
  if (!entry) return null;
  const { build: _build, ...meta } = entry;
  return meta;
}

/**
 * Flatten a native Ninerr component blueprint into document-model `insert-node` operations
 * (either as detached editable layers under `parentId` or wrapped inside a `component-definition`).
 */
export function buildComponentOperations(id, {
  parentId = null,
  insertIndex = 0,
  idPrefix = "cmp",
  asDefinition = false,
  options = {},
} = {}) {
  const entry = typeof id === "string" ? COMPONENT_MAP.get(id.trim().toLowerCase()) : null;
  if (!entry) throw new Error(`unknown Ninerr component: ${String(id)}`);
  const safeOptions = options !== null && typeof options === "object" && !Array.isArray(options) ? options : {};
  const idSuffix = typeof idPrefix === "string" ? idPrefix.replace(/[^A-Za-z0-9_-]/gu, "").slice(0, 48) || "default" : "default";
  const rootSpec = entry.build({ ...safeOptions, idSuffix });
  const operations = [];
  let seq = 0;
  const nextId = () => {
    seq += 1;
    return `${idPrefix}-${seq}`;
  };

  let containerParentId = parentId;
  let containerIndex = insertIndex;
  let definitionId = null;

  if (asDefinition) {
    definitionId = `${idPrefix}-def`;
    operations.push({
      type: "insert-node",
      parentId: null,
      index: insertIndex,
      node: {
        id: definitionId,
        type: "component-definition",
        props: {
          name: entry.name,
          description: entry.summary,
          properties: [],
          variants: [],
        },
      },
    });
    containerParentId = definitionId;
    containerIndex = 0;
  }

  let rootNodeId = null;
  const emit = (spec, pid, idx) => {
    const nodeId = nextId();
    if (rootNodeId === null) rootNodeId = nodeId;
    const props = {
      name: spec.name,
      tag: spec.tag,
      ...(spec.text !== undefined ? { text: spec.text } : {}),
      ...(spec.attributes ? { attributes: { ...spec.attributes } } : {}),
      ...(spec.style ? { style: { ...spec.style } } : {}),
      ...(spec.stylesheet ? { stylesheet: spec.stylesheet } : {}),
    };
    operations.push({
      type: "insert-node",
      parentId: pid,
      index: idx,
      node: { id: nodeId, type: spec.type, props },
    });
    for (let i = 0; i < (spec.children?.length ?? 0); i += 1) {
      emit(spec.children[i], nodeId, i);
    }
  };

  emit(rootSpec, containerParentId, containerIndex);
  return {
    componentId: entry.id,
    componentName: entry.name,
    category: entry.category,
    definitionId,
    rootNodeId,
    nodeCount: seq,
    operations,
  };
}
