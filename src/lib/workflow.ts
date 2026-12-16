export const families = {
  image: { title: "Images", accept: ".jpg,.jpeg,.png,.webp,.avif", hint: "JPEG, PNG, WebP or AVIF", targets: ["photo-editor", "image-resize", "image-compress"] },
  pdf: { title: "PDFs", accept: ".pdf", hint: "PDF documents", targets: ["pdf-studio", "pdf-viewer", "pdf-sign"] },
  audio: { title: "Audio", accept: ".mp3,.wav,.ogg,.m4a,.flac,.aac,.webm,.opus,.mp4", hint: "Audio or an MP4/WebM with a browser-supported audio track", targets: ["audio-trimmer", "audio-normalize", "audio-inspector"] },
  csv: { title: "CSV", accept: ".csv,.tsv", hint: "CSV or TSV", targets: ["csv-studio"] },
  json: { title: "JSON", accept: ".json", hint: "JSON files", targets: ["json-formatter", "json-to-ts", "jsonpath-tester"] },
  text: { title: "Text", accept: ".txt,.md", hint: "Plain text or Markdown", targets: ["word-counter", "text-transform", "text-replace"] },
} as const;

export type Family = keyof typeof families;
export const familyKeys = Object.keys(families) as Family[];
export function fileFamily(file: Pick<File, "name" | "type">) {
  const extension = file.name.toLowerCase().match(/\.[^.]+$/)?.[0];
  return familyKeys.find((key) => extension && families[key].accept.split(",").includes(extension));
}

type Field = { label: string } & (
  | { type: "number"; initial: string; min: number; max: number; step: number }
  | { type: "choice"; initial: string; choices: string[] }
  | { type: "text"; initial: string }
);
type Operation = {
  title: string;
  input: Family;
  output?: Family;
  fields: Record<string, Field>;
  note?: string;
};
const number = (label: string, value: number, min: number, max: number, step = 1): Field =>
  ({ label, type: "number", initial: String(value), min, max, step });
const choice = (label: string, ...choices: string[]): Field =>
  ({ label, type: "choice", initial: choices[0], choices });
const watermark: Field = { label: "Watermark text", type: "text", initial: "DRAFT" };
const opacity = number("Opacity (%)", 35, 10, 90);
const rate = choice("Sample rate (Hz)", "44100", "48000", "22050", "16000");

const definitions = {
  resize: { title: "Resize to fit", input: "image", fields: {
    width: number("Max width (px)", 1600, 1, 6144), height: number("Max height (px)", 1200, 1, 6144),
  }, note: "Keeps proportions and avoids enlarging small images. Outputs PNG." },
  imageMark: { title: "Watermark image", input: "image", fields: {
    watermark, opacity, position: choice("Placement", "Corner", "Tiled"),
  }, note: "Outputs PNG with a maximum edge of 3,600 px." },
  encode: { title: "Compress & convert", input: "image", fields: {
    format: choice("Format", "WebP", "JPEG", "PNG"), quality: number("Quality (%)", 82, 5, 100),
  }, note: "Place last for the final format. JPEG uses a white background." },
  merge: { title: "Merge PDFs", input: "pdf", fields: {}, note: "Combines all PDFs in the order shown. This step runs first." },
  rotate: { title: "Rotate pages", input: "pdf", fields: { angle: choice("Clockwise (°)", "90", "180", "270") } },
  pdfCompress: { title: "Compress PDF", input: "pdf", fields: {
    dpi: number("Resolution (DPI)", 110, 72, 240), quality: number("JPEG quality (%)", 72, 15, 95),
    color: choice("Color", "Original", "Grayscale"),
  }, note: "Turns pages into images. Text selection, links, forms and signatures will be lost." },
  stamp: { title: "Watermark PDF", input: "pdf", fields: { watermark, opacity } },
  pages: { title: "Add page numbers", input: "pdf", fields: {
    start: number("First number", 1, 1, 99999), position: choice("Position", "Bottom center", "Bottom right"),
  } },
  strip: { title: "Remove PDF metadata", input: "pdf", fields: {} },
  trim: { title: "Trim audio", input: "audio", fields: {
    start: number("Start (s)", 0, 0, 86400, 0.01), end: number("End (s)", 2, 0.05, 86400, 0.01),
  } },
  speed: { title: "Adjust speed", input: "audio", fields: { speed: number("Speed (×)", 1.25, 0.5, 2, 0.05) } },
  normalize: { title: "Normalize peak", input: "audio", note: "Sets the peak to −1 dBFS and exports WAV.", fields: { rate } },
  wav: { title: "Extract or convert to WAV", input: "audio", note: "For MP4 and WebM, only the audio track is exported.", fields: { rate, mode: choice("Channels", "Up to stereo", "Mono") } },
  clean: { title: "Clean CSV", input: "csv", fields: { header: choice("Header row", "Yes", "No") },
    note: "Trims cells and removes empty rows. Outputs CSV with a header." },
  csvJson: { title: "Convert CSV to JSON", input: "csv", output: "json", fields: {
    header: choice("Header row", "Yes", "No"), values: choice("Cell values", "Keep text", "Infer types"),
  } },
  validate: { title: "Validate JSON", input: "json", fields: {} },
  format: { title: "Format JSON", input: "json", fields: {
    spacing: choice("Indentation", "2 spaces", "4 spaces", "Tab", "Minify"), order: choice("Keys", "Original", "Sort A–Z"),
  } },
  spaces: { title: "Trim whitespace", input: "text", fields: { trim: choice("Trim", "Each line", "Whole document") } },
  letterCase: { title: "Change case", input: "text", fields: { mode: choice("Case", "Uppercase", "Lowercase") } },
} satisfies Record<string, Operation>;

export type Action = keyof typeof definitions;
export const operations: Record<Action, Operation> = definitions;
export const actions = Object.keys(operations) as Action[];
export type Step = { action: Action; options: Record<string, string> };
export type Workflow = { family: Family; steps: Step[] };
export const STEP_LIMIT = 12;
export const starter: Record<Family, Action[]> = {
  image: ["resize", "encode"], pdf: ["pages"], audio: ["normalize"],
  csv: ["csvJson", "format", "validate"], json: ["format", "validate"], text: ["spaces", "letterCase"],
};
export function makeStep(action: Action): Step {
  const fields = Object.entries(operations[action].fields);
  return { action, options: Object.fromEntries(fields.map(([key, field]) => [key, field.initial])) };
}
export function buildWorkflow(family: Family, list = starter[family]): Workflow {
  return { family, steps: list.map(makeStep) };
}
export function outputKind(flow: Workflow): Family {
  return flow.steps.reduce((kind, step) => operations[step.action].output ?? kind, flow.family);
}
export function compatible(flow: Workflow) {
  let current = flow.family;
  return flow.steps.every(({ action }, i) => {
    const op = operations[action];
    if (op.input !== current || (action === "merge" && i !== 0)) return false;
    current = op.output ?? current;
    return true;
  });
}
export function workflowError(flow: Workflow): string | null {
  if (flow.steps.length === 0) return "Add a step to continue.";
  if (flow.steps.length > STEP_LIMIT || !compatible(flow)) return "These steps cannot run in this order.";
  for (const [index, { action, options }] of flow.steps.entries()) {
    const prefix = "Step " + (index + 1) + " · ";
    for (const [key, field] of Object.entries(operations[action].fields)) {
      const value = options[key];
      if (typeof value !== "string" || !value.trim() || value.length > 80) return prefix + "Check " + field.label + ".";
      if (field.type === "choice" && !field.choices.includes(value)) return prefix + "Choose " + field.label + ".";
      if (field.type === "number") {
        const n = Number(value);
        if (!Number.isFinite(n) || n < field.min || n > field.max ||
            Math.abs(n / field.step - Math.round(n / field.step)) > 0.00001) {
          return prefix + field.label + " must be between " + field.min + " and " + field.max + ".";
        }
      }
    }
    if (action === "trim" && Number(options.end) - Number(options.start) < 0.049999) {
      return prefix + "End must be at least 0.05 seconds after start.";
    }
  }
  return null;
}

// Reconstruct only known settings. No source data, filenames or results belong in a preset.
export function readWorkflow(data: unknown): Workflow | null {
  if (!data || typeof data !== "object" || !("family" in data) || !("steps" in data) ||
      !familyKeys.includes(data.family as Family) || !Array.isArray(data.steps) || data.steps.length > STEP_LIMIT) return null;
  const flow: Workflow = { family: data.family as Family, steps: [] };
  for (const raw of data.steps) {
    if (!raw || !actions.includes(raw.action) || !raw.options) return null;
    const step = makeStep(raw.action);
    for (const key of Object.keys(step.options)) step.options[key] = raw.options[key];
    flow.steps.push(step);
  }
  return workflowError(flow) ? null : flow;
}

export type WorkflowWorkspace = { flow: Workflow; drafts: Partial<Record<Family, Workflow>> };

export function readWorkspace(raw: unknown): WorkflowWorkspace | null {
  if (!raw || typeof raw !== "object" || !("flow" in raw) || !("drafts" in raw) ||
    !raw.drafts || typeof raw.drafts !== "object") return null;
  const flow = readWorkflow(raw.flow);
  if (!flow) return null;
  const drafts: WorkflowWorkspace["drafts"] = {};
  for (const [key, value] of Object.entries(raw.drafts)) {
    if (key === flow.family) continue;
    const draft = readWorkflow(value);
    if (!draft || draft.family !== key) return null;
    drafts[draft.family] = draft;
  }
  return { flow, drafts };
}
