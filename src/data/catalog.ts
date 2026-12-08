export type CategoryId =
  | "images"
  | "pdf"
  | "data"
  | "developer"
  | "text"
  | "design"
  | "media"
  | "security"
  | "files"
  | "utilities";

export type CategoryGroup =
  | "Documents & Data"
  | "Media & Design"
  | "Dev & Security"
  | "Core Utilities";

export type EngineTarget =
  | "Canvas / OffscreenCanvas"
  | "Web Worker"
  | "Web Crypto"
  | "Browser Native";

export type InputKind =
  | "image"
  | "pdf"
  | "json"
  | "csv"
  | "svg"
  | "markdown"
  | "code"
  | "color"
  | "audio"
  | "video"
  | "zip"
  | "text"
  | "binary";

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  group: CategoryGroup;
  tagline: string;
  description: string;
  accentVar: string;
  badgeText: string;
}

export interface ToolEntry {
  slug: string;
  name: string;
  categoryId: CategoryId;
  tagline: string;
  description: string;
  engineTarget: EngineTarget;
  accepts: InputKind[];
  tags: string[];
  featured?: boolean;
  capabilities: string[];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "images",
    name: "Images",
    group: "Media & Design",
    tagline: "Edit, compress & convert",
    description:
      "Pixel-level editing, format conversion, and batch compression offloaded to OffscreenCanvas.",
    accentVar: "var(--sky)",
    badgeText: "Canvas",
  },
  {
    id: "pdf",
    name: "PDF & Docs",
    group: "Documents & Data",
    tagline: "Assemble, redact & render",
    description:
      "Merge, split, compress, redact, and rasterize PDF documents directly in memory.",
    accentVar: "var(--rose)",
    badgeText: "Worker",
  },
  {
    id: "data",
    name: "Data & Tables",
    group: "Documents & Data",
    tagline: "Inspect, clean & transform",
    description:
      "Structured formatting, schema inspection, and tabular profiling in background workers.",
    accentVar: "var(--emerald)",
    badgeText: "Worker",
  },
  {
    id: "developer",
    name: "Developer",
    group: "Dev & Security",
    tagline: "Debug, diff & decode",
    description:
      "Regex testing, side-by-side diffs, token decoding, and schedule verification offline.",
    accentVar: "var(--indigo)",
    badgeText: "Worker",
  },
  {
    id: "text",
    name: "Text & Writing",
    group: "Documents & Data",
    tagline: "Draft, sanitize & preview",
    description:
      "Sanitized live Markdown workspace with remote-image blocking and clean HTML export.",
    accentVar: "var(--amber)",
    badgeText: "Native",
  },
  {
    id: "design",
    name: "Design & SVG",
    group: "Media & Design",
    tagline: "Gradients & high-res PNGs",
    description:
      "Multi-stop linear, radial, and conic CSS gradient builder with PNG export.",
    accentVar: "var(--rose)",
    badgeText: "Native",
  },
  {
    id: "media",
    name: "Audio & Video",
    group: "Media & Design",
    tagline: "Inspect, clip & extract",
    description:
      "Waveform inspection, lossless WAV clipping, frame extraction, and animated GIF export.",
    accentVar: "var(--indigo)",
    badgeText: "Web Audio",
  },
  {
    id: "security",
    name: "Security & Crypto",
    group: "Dev & Security",
    tagline: "Hash & verify checksums",
    description:
      "Hardware-backed Web Crypto hashing and file checksum verification locally.",
    accentVar: "var(--accent)",
    badgeText: "Crypto",
  },
  {
    id: "files",
    name: "Archives & Files",
    group: "Core Utilities",
    tagline: "Pack, extract & encode QR",
    description:
      "Browser-native ZIP archive inspection/packing and offline QR & barcode generation.",
    accentVar: "var(--sky)",
    badgeText: "Worker",
  },
  {
    id: "utilities",
    name: "Calculators & Units",
    group: "Core Utilities",
    tagline: "Convert, scale & measure",
    description:
      "Zero-latency unit matrices across length, storage, CSS, mass, temperature, time, and speed.",
    accentVar: "var(--amber)",
    badgeText: "Native",
  },
];

export const TOOLS: ToolEntry[] = [
  // Images
  {
    slug: "photo-editor",
    name: "Photo Studio",
    categoryId: "images",
    tagline: "Crop, grade, filter & layer locally",
    description:
      "Non-destructive canvas adjustments, cropping, and annotations processed strictly in your browser.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["crop", "filter", "resize", "png", "jpeg", "webp"],
    featured: true,
    capabilities: ["Aspect Ratio", "Exposure & Contrast", "Caption Stamp", "Export Format"],
  },
  {
    slug: "image-compress",
    name: "Image Compressor",
    categoryId: "images",
    tagline: "Shrink PNG, JPEG, WebP & AVIF",
    description:
      "Compare original vs compressed byte size side-by-side before saving locally.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["compress", "optimize", "webp", "avif", "size"],
    featured: true,
    capabilities: ["Target Format", "Quality (1-100)", "Strip EXIF", "Max Width"],
  },
  {
    slug: "image-convert",
    name: "Format Converter",
    categoryId: "images",
    tagline: "Convert raster & SVG assets",
    description:
      "Transcode PNG, JPEG, WebP, AVIF, and SVG frames without sending assets to a server.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image", "svg"],
    tags: ["convert", "png", "webp", "svg", "batch"],
    capabilities: ["Output Codec", "Background Fill", "Scale Factor"],
  },
  {
    slug: "screenshot-studio",
    name: "Frame Studio",
    categoryId: "images",
    tagline: "Backdrop, shadows & device frames",
    description:
      "Wrap product captures in clean gradients, rounded corners, and studio padding.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["mockup", "screenshot", "padding", "shadow"],
    capabilities: ["Canvas Ratio", "Corner Radius", "Shadow Depth", "Backdrop Preset"],
  },

  // PDF
  {
    slug: "pdf-studio",
    name: "PDF Workbench",
    categoryId: "pdf",
    tagline: "Merge, split, reorder & annotate",
    description:
      "Multi-document page grid to reorganize, rotate, merge, and export PDFs client-side.",
    engineTarget: "Web Worker",
    accepts: ["pdf", "image"],
    tags: ["pdf", "merge", "split", "rotate", "pages"],
    featured: true,
    capabilities: ["Page Selection", "Rotation Step", "Merge Order", "Output Mode"],
  },
  {
    slug: "pdf-compress",
    name: "PDF Compressor",
    categoryId: "pdf",
    tagline: "Reduce document footprint locally",
    description:
      "Downsample embedded bitmap assets and prune unused PDF object streams in-tab.",
    engineTarget: "Web Worker",
    accepts: ["pdf"],
    tags: ["pdf", "compress", "shrink", "dpi"],
    capabilities: ["Compression Preset", "Target DPI", "Grayscale Mode"],
  },
  {
    slug: "pdf-redact",
    name: "PDF Redactor",
    categoryId: "pdf",
    tagline: "Flatten & scrub sensitive regions",
    description:
      "Mask confidential text and rasterize redacted pages so underlying glyphs are permanently removed.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["pdf"],
    tags: ["redact", "privacy", "flatten", "security"],
    capabilities: ["Redaction Color", "Flatten DPI", "Strip Metadata"],
  },
  {
    slug: "pdf-to-images",
    name: "PDF to Images",
    categoryId: "pdf",
    tagline: "Render PDF pages at custom DPI",
    description:
      "Export individual pages or ZIP bundles as high-DPI PNG or WebP images.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["pdf"],
    tags: ["pdf", "png", "export", "dpi"],
    capabilities: ["Page Range", "Render Scale (DPI)", "Output Archive"],
  },

  // Data
  {
    slug: "json-formatter",
    name: "JSON Lab",
    categoryId: "data",
    tagline: "Format, tree-inspect & schema check",
    description:
      "Pretty-print, sort keys, inspect tree nodes, and convert JSON payloads locally.",
    engineTarget: "Web Worker",
    accepts: ["json", "text"],
    tags: ["json", "format", "validate", "yaml", "schema"],
    featured: true,
    capabilities: ["Indentation", "Sort Keys", "JSON Lines", "View Mode (Raw/Tree/YAML)"],
  },
  {
    slug: "csv-studio",
    name: "CSV Studio",
    categoryId: "data",
    tagline: "Profile, clean & convert tables",
    description:
      "Explore large spreadsheets, infer column types, deduplicate rows, and export JSON or TSV.",
    engineTarget: "Web Worker",
    accepts: ["csv", "text"],
    tags: ["csv", "tsv", "table", "spreadsheet", "profile"],
    featured: true,
    capabilities: ["Delimiter", "Header Row", "Trim Cells", "Export Target"],
  },

  // Developer
  {
    slug: "regex-tester",
    name: "Regex Playground",
    categoryId: "developer",
    tagline: "Live match highlights & capture groups",
    description:
      "Evaluate expressions with flag toggles, named capture inspection, and replace previews.",
    engineTarget: "Web Worker",
    accepts: ["text", "code"],
    tags: ["regex", "pattern", "match", "replace"],
    featured: true,
    capabilities: ["Flags (g, i, m, u)", "Replacement Pattern", "Timeout Guard"],
  },
  {
    slug: "diff-checker",
    name: "Diff Inspector",
    categoryId: "developer",
    tagline: "Compare code, JSON, or prose side by side",
    description:
      "Compute line and inline token diffs locally with whitespace and case options.",
    engineTarget: "Web Worker",
    accepts: ["text", "code", "json"],
    tags: ["diff", "compare", "merge", "patch"],
    capabilities: ["Diff Mode (Split/Unified)", "Ignore Whitespace", "JSON Normalize"],
  },

  // Text
  {
    slug: "markdown-studio",
    name: "Markdown Studio",
    categoryId: "text",
    tagline: "Sanitized live preview & clean export",
    description:
      "Write Markdown with split preview, remote-image blocking, and clean HTML export.",
    engineTarget: "Browser Native",
    accepts: ["markdown", "text"],
    tags: ["markdown", "md", "preview", "editor", "html"],
    featured: true,
    capabilities: ["View Split", "Block Remote Images", "Export Format"],
  },

  // Design
  {
    slug: "gradient-lab",
    name: "Gradient Lab",
    categoryId: "design",
    tagline: "Linear, radial & conic CSS/PNG builder",
    description:
      "Compose multi-stop CSS gradients with live angle handles and high-res PNG export.",
    engineTarget: "Browser Native",
    accepts: ["color", "text"],
    tags: ["gradient", "css", "conic", "design", "png"],
    featured: true,
    capabilities: ["Gradient Type", "Angle & Origin", "Color Stops", "PNG Resolution"],
  },

  // Media
  {
    slug: "audio-inspector",
    name: "Audio Inspector",
    categoryId: "media",
    tagline: "Waveforms, sample rate & loudness",
    description:
      "Decode audio buffers locally to inspect channels, peak dB, duration, and tags.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["audio", "waveform", "mp3", "wav", "metadata"],
    capabilities: ["Waveform Zoom", "Channel Split", "Loudness View"],
  },
  {
    slug: "audio-trimmer",
    name: "Audio Clipper",
    categoryId: "media",
    tagline: "Trim clips & export lossless WAV",
    description:
      "Select time ranges visually and bounce trimmed WAV segments in-browser.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["trim", "cut", "wav", "audio"],
    capabilities: ["Start / End Range", "Fade In / Out", "Sample Rate"],
  },
  {
    slug: "video-frame-grab",
    name: "Frame Extractor",
    categoryId: "media",
    tagline: "Step frames & export clean stills",
    description:
      "Seek frame-accurately through local video files and export PNG frames.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["video"],
    tags: ["video", "frame", "screenshot", "mp4", "webm"],
    capabilities: ["Timestamp / Frame", "Export Format", "Batch Interval"],
  },
  {
    slug: "gif-maker",
    name: "Clip to GIF",
    categoryId: "media",
    tagline: "Transcode clips with palette tuning",
    description:
      "Convert short video clips into optimized looping GIFs inside background workers.",
    engineTarget: "Web Worker",
    accepts: ["video"],
    tags: ["gif", "video", "loop", "fps"],
    capabilities: ["Frame Rate (FPS)", "Target Width", "Palette Tuning"],
  },

  // Security
  {
    slug: "hash-generator",
    name: "Hash & Checksum",
    categoryId: "security",
    tagline: "SHA-256/512 & file checksum verify",
    description:
      "Stream files or text through Web Crypto SubtleCrypto to verify digests locally.",
    engineTarget: "Web Crypto",
    accepts: ["text", "binary", "code"],
    tags: ["hash", "sha256", "checksum", "verify"],
    featured: true,
    capabilities: ["Digest Algorithm", "Output Encoding (Hex/Base64)", "Expected Checksum"],
  },

  // Files
  {
    slug: "zip-studio",
    name: "Archive Studio",
    categoryId: "files",
    tagline: "Browse, extract & pack ZIP bundles",
    description:
      "Inspect directory trees inside ZIP archives or package local files without uploading.",
    engineTarget: "Web Worker",
    accepts: ["zip", "binary"],
    tags: ["zip", "archive", "extract", "compress"],
    capabilities: ["Compression Level", "Folder Structure", "Filter Pattern"],
  },
  {
    slug: "qr-studio",
    name: "QR & Barcode Studio",
    categoryId: "files",
    tagline: "Crisp SVG & PNG codes offline",
    description:
      "Generate customizable QR codes (URLs, Wi-Fi, email) and linear barcodes (Code 128, EAN-13, UPC) with SVG & PNG export.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["text"],
    tags: ["qr", "barcode", "svg", "wifi"],
    capabilities: ["Error Correction", "Quiet Zone", "Foreground / Background"],
  },

  // Utilities
  {
    slug: "unit-converter",
    name: "Unit Matrix",
    categoryId: "utilities",
    tagline: "Length, mass, data, CSS & physics",
    description:
      "Instant simultaneous conversion across engineering, CSS, storage, and SI units.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["unit", "convert", "bytes", "px", "rem"],
    capabilities: ["Dimension Group", "Precision", "Base Reference"],
  },
];

export const QUICK_STARTER_SLUGS = [
  "image-compress",
  "pdf-studio",
  "json-formatter",
  "markdown-studio",
  "gradient-lab",
  "hash-generator",
];

export function getCategoryById(id: string): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function getToolBySlug(slug: string): ToolEntry | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function getToolsByCategory(categoryId: CategoryId): ToolEntry[] {
  return TOOLS.filter((t) => t.categoryId === categoryId);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface ClassificationResult {
  kind: InputKind;
  label: string;
  summary: string;
  preview: string;
  matchedTools: ToolEntry[];
}

export function classifyFileInput(file: File): ClassificationResult {
  const name = file.name;
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  const mime = file.type.toLowerCase();

  let kind: InputKind = "binary";
  let label = "Binary File";

  if (ext === "svg" || mime === "image/svg+xml") {
    kind = "svg";
    label = "SVG Vector";
  } else if (mime.startsWith("image/") || ["png", "jpg", "jpeg", "webp", "avif", "gif"].includes(ext)) {
    kind = "image";
    label = `${ext ? ext.toUpperCase() : "Raster"} Image`;
  } else if (mime === "application/pdf" || ext === "pdf") {
    kind = "pdf";
    label = "PDF Document";
  } else if (ext === "json" || mime === "application/json") {
    kind = "json";
    label = "JSON Payload";
  } else if (ext === "csv" || ext === "tsv" || mime === "text/csv") {
    kind = "csv";
    label = ext === "tsv" ? "TSV Table" : "CSV Dataset";
  } else if (ext === "yaml" || ext === "yml") {
    kind = "code";
    label = "YAML Config";
  } else if (ext === "md" || ext === "mdx" || mime === "text/markdown") {
    kind = "markdown";
    label = "Markdown Document";
  } else if (mime.startsWith("audio/") || ["mp3", "wav", "ogg", "flac", "m4a", "aac"].includes(ext)) {
    kind = "audio";
    label = "Audio Track";
  } else if (mime.startsWith("video/") || ["mp4", "webm", "mov", "mkv"].includes(ext)) {
    kind = "video";
    label = "Video Clip";
  } else if (ext === "zip" || mime === "application/zip" || mime === "application/x-zip-compressed") {
    kind = "zip";
    label = "ZIP Archive";
  } else if (mime.startsWith("text/") || ["txt", "log", "ts", "tsx", "js", "py", "sql", "tex"].includes(ext)) {
    kind = ext === "txt" || ext === "log" ? "text" : "code";
    label = ext ? `${ext.toUpperCase()} File` : "Plain Text";
  }

  const matched = TOOLS.filter((t) => t.accepts.includes(kind)).slice(0, 6);
  const fallback =
    matched.length > 0
      ? matched
      : TOOLS.filter((t) => ["hash-generator", "zip-studio", "json-formatter"].includes(t.slug));

  return {
    kind,
    label,
    summary: `${name} · ${formatBytes(file.size)}`,
    preview: `${mime || "application/octet-stream"} · Inspected locally via File API`,
    matchedTools: fallback,
  };
}

export function classifyTextInput(raw: string): ClassificationResult {
  const trimmed = raw.trim();
  const lines = raw.split(/\r?\n/).length;
  const bytes = new Blob([raw]).size;

  let kind: InputKind = "text";
  let label = "Plain Text";

  if (
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"))
  ) {
    try {
      JSON.parse(trimmed);
      kind = "json";
      label = "Valid JSON";
    } catch {
      kind = "code";
      label = "JSON-like Snippet";
    }
  } else if (/^<svg[\s>]/i.test(trimmed)) {
    kind = "svg";
    label = "SVG Markup";
  } else if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed) || /^(rgb|hsl|oklch)\(/i.test(trimmed)) {
    kind = "color";
    label = "Color Value";
  } else if (/^#{1,6}\s+.+/m.test(trimmed) || /```[\s\S]*```/.test(trimmed)) {
    kind = "markdown";
    label = "Markdown Text";
  } else if (lines >= 2 && /^[^,\n]+(,[^,\n]+)+$/m.test(trimmed)) {
    kind = "csv";
    label = "Delimited Table (CSV)";
  } else if (/^[\w-]+:\s+.+/m.test(trimmed) && !trimmed.startsWith("http")) {
    kind = "code";
    label = "Key-Value Config";
  }

  const matched = TOOLS.filter((t) => t.accepts.includes(kind));
  const padded =
    matched.length >= 4
      ? matched.slice(0, 6)
      : [
          ...matched,
          ...TOOLS.filter(
            (t) =>
              !matched.some((m) => m.slug === t.slug) &&
              t.accepts.includes("text")
          ),
        ].slice(0, 6);

  return {
    kind,
    label,
    summary: `${raw.length} chars · ${lines} ${lines === 1 ? "line" : "lines"} · ${formatBytes(bytes)}`,
    preview: trimmed.slice(0, 140) + (trimmed.length > 140 ? "…" : ""),
    matchedTools: padded,
  };
}
