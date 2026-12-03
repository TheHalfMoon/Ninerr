// Ninerr's MCP tool surface and its classification, shared by the contract validators
// (index.mjs), tool-call authorization (authorization.mjs) and the studio host's server.
export const MCP_TRANSPORTS = Object.freeze(["stdio", "http"]);

// Every tool the server offers, with the class it is authorized by: `read` needs the `read`
// capability, `write` needs `document-write`, and `consequential` needs `document-write`
// plus the person's confirmation of that exact call. A name not listed here is unknown and
// is denied without consulting a policy.
const CLASSES = Object.freeze({
  project_info: "read",
  layer_tree: "read",
  layer_details: "read",
  layer_children: "read",
  find_layers: "read",
  selection: "read",
  layer_code: "read",
  search_design_references: "read",
  get_design_reference: "read",
  guide: "read",
  finish_task: "read",
  create_frame: "write",
  create_layers: "write",
  set_text: "write",
  rename_layers: "write",
  set_styles: "write",
  set_attributes: "write",
  set_layout: "write",
  move_layers: "write",
  duplicate_layers: "write",
  delete_layers: "consequential",
  // Design tokens and components (ADR-0004 and ADR-0005, accepted 2026-11-09), in the order the
  // server lists them.
  design_tokens: "read",
  set_token: "write",
  add_token_mode: "write",
  rename_token: "write",
  delete_token: "consequential",
  set_layer_modes: "write",
  list_components: "read",
  create_component: "write",
  add_component_property: "write",
  insert_instance: "write",
  instance_layers: "read",
  set_instance_values: "write",
  set_instance_override: "write",
  reset_instance: "write",
  detach_instance: "write",
  // Component library search & detail (native Ninerr blueprints and offline catalog reference records): read only.
  search_components: "read",
  get_component: "read",
  // The project's history, and the calling agent's own undo and redo.
  project_history: "read",
  undo_change: "write",
  redo_change: "write",
  // Code, markup and tokens imported into the project; code and previews exported to exports/.
  import_source: "write",
  export_design: "write",
  // Design intelligence: briefs, archetypes, multi-direction planning, taste critique, motion, and skills.
  design_intelligence: "read",
  set_design_brief: "write",
  apply_motion: "write",
  // Native editable Ninerr components and design-system operations (audit, theme migration, high-contrast, breakpoints).
  instantiate_component: "write",
  audit_design_system: "read",
  migrate_theme: "write",
  // Real-browser rendering, visual pixel diff, unified Ninerr Critic, and bounded in-memory improvement.
  render_preview: "write",
  critique_design: "read",
  improve_design: "write",
  // Existing-application codebase inspection, import, AST-verified redesign planning, and human-confirmed apply/rollback.
  inspect_codebase: "read",
  import_from_codebase: "write",
  plan_redesign: "read",
  apply_redesign: "consequential",
  // Local rights-aware design reference packs and offline pattern extraction.
  manage_references: "write",
});

export const MCP_TOOL_NAMES = Object.freeze(Object.keys(CLASSES));
export const TOOL_NAME_SET = new Set(MCP_TOOL_NAMES);

export class MCPContractError extends Error {
  constructor(message) {
    super(message);
    this.name = "MCPContractError";
  }
}

export function assertPlainObject(value, label) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new MCPContractError(`${label} must be a plain object`);
  }
}

export function assertNonEmptyString(value, label) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new MCPContractError(`${label} must be a non-empty string`);
  }
}

/** The class a tool is authorized by: read, write, consequential, or unknown. */
export function classifyTool(name) {
  assertNonEmptyString(name, "tool name");
  return Object.hasOwn(CLASSES, name) ? CLASSES[name] : "unknown";
}
