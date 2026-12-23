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
  | "docx"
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
  indexLabel: string;
  name: string;
  shortLabel: string;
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
  popular?: boolean;
  formatBadge?: string;
  capabilities: string[];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "images",
    indexLabel: "01",
    name: "Images",
    shortLabel: "Images",
    group: "Media & Design",
    tagline: "Edit, compress & convert",
    description:
      "Crop photos, shrink large images and convert between formats.",
    accentVar: "var(--sky)",
    badgeText: "Canvas",
  },
  {
    id: "pdf",
    indexLabel: "02",
    name: "PDF & Docs",
    shortLabel: "PDF",
    group: "Documents & Data",
    tagline: "Assemble, redact & render",
    description:
      "Merge documents, reorder pages and sign or compress a PDF.",
    accentVar: "var(--rose)",
    badgeText: "Worker",
  },
  {
    id: "data",
    indexLabel: "03",
    name: "Data & Tables",
    shortLabel: "Data",
    group: "Documents & Data",
    tagline: "Inspect, clean & transform",
    description:
      "Clean up CSV tables, format JSON and explore your data.",
    accentVar: "var(--emerald)",
    badgeText: "Worker",
  },
  {
    id: "developer",
    indexLabel: "04",
    name: "Developer",
    shortLabel: "Dev",
    group: "Dev & Security",
    tagline: "Debug, diff & decode",
    description:
      "Compare code, test expressions and format SQL queries.",
    accentVar: "var(--indigo)",
    badgeText: "Worker",
  },
  {
    id: "text",
    indexLabel: "05",
    name: "Text & Writing",
    shortLabel: "Writing",
    group: "Documents & Data",
    tagline: "Draft, sanitize & preview",
    description:
      "Write Markdown, count words and compare drafts.",
    accentVar: "var(--amber)",
    badgeText: "Native",
  },
  {
    id: "design",
    indexLabel: "06",
    name: "Design & SVG",
    shortLabel: "Design",
    group: "Media & Design",
    tagline: "Gradients & high-res PNGs",
    description:
      "Build gradients, check contrast and optimize SVG files.",
    accentVar: "var(--rose)",
    badgeText: "Native",
  },
  {
    id: "media",
    indexLabel: "07",
    name: "Audio & Video",
    shortLabel: "Media",
    group: "Media & Design",
    tagline: "Inspect, clip & extract",
    description:
      "Trim recordings, combine audio and turn video clips into GIFs.",
    accentVar: "var(--indigo)",
    badgeText: "Web Audio",
  },
  {
    id: "security",
    indexLabel: "08",
    name: "Security & Crypto",
    shortLabel: "Security",
    group: "Dev & Security",
    tagline: "Hash & verify checksums",
    description:
      "Generate passwords, verify checksums and strip photo metadata.",
    accentVar: "var(--accent)",
    badgeText: "Crypto",
  },
  {
    id: "files",
    indexLabel: "09",
    name: "Archives & Files",
    shortLabel: "Files",
    group: "Core Utilities",
    tagline: "Pack, extract & encode QR",
    description:
      "Create ZIP archives, find duplicates and rename files in batches.",
    accentVar: "var(--sky)",
    badgeText: "Worker",
  },
  {
    id: "utilities",
    indexLabel: "10",
    name: "Calculators & Units",
    shortLabel: "Units",
    group: "Core Utilities",
    tagline: "Convert, scale & measure",
    description:
      "Convert units, calculate percentages and work out dates.",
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
    popular: true,
    formatBadge: "Image",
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
    popular: true,
    formatBadge: "Image",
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
    formatBadge: "SVG / PNG",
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
  {
    slug: "contact-sheet",
    name: "Contact Sheet",
    categoryId: "images",
    tagline: "Lay out many images in a grid",
    description:
      "Arrange multiple photos into a clean captioned grid with custom columns and export PNG or PDF.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["contact", "sheet", "grid", "collage", "thumbnails"],
    featured: true,
    formatBadge: "Image",
    capabilities: ["Column Grid", "Tile Aspect", "Filename Labels", "PNG & PDF Export"],
  },
  {
    slug: "batch-image",
    name: "Batch Image Processor",
    categoryId: "images",
    tagline: "Resize, convert & compress to ZIP",
    description:
      "Process dozens of PNG, JPEG, or WebP images simultaneously, strip EXIF, and download as ZIP.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["batch", "resize", "compress", "webp", "zip"],
    popular: true,
    formatBadge: "ZIP archive",
    capabilities: ["Max Width", "Format Transcode", "Quality Scale", "ZIP Bundle"],
  },
  {
    slug: "image-resize",
    name: "Resize Image",
    categoryId: "images",
    tagline: "Scale exact pixel width & height",
    description:
      "Resize images to exact pixel dimensions or percentage presets with locked aspect ratio.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["resize", "dimensions", "pixels", "scale"],
    formatBadge: "Image",
    capabilities: ["Exact Pixels", "Aspect Lock", "Scale %", "Output Codec"],
  },
  {
    slug: "image-crop",
    name: "Crop & Rotate Image",
    categoryId: "images",
    tagline: "Aspect crop, 90° rotate & flip",
    description:
      "Trim photos to 16:9, 4:3, 1:1, or 9:16 presets, rotate, and mirror horizontally or vertically.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["crop", "rotate", "flip", "aspect"],
    formatBadge: "Image",
    capabilities: ["Aspect Ratio", "90° Rotate", "Flip Axis", "Clean Export"],
  },
  {
    slug: "image-redact",
    name: "Pixelate & Blur",
    categoryId: "images",
    tagline: "Mask sensitive regions locally",
    description:
      "Drag pixelate or Gaussian blur boxes over faces, keys, or private text before sharing.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["pixelate", "blur", "censor", "redact", "privacy"],
    formatBadge: "Image",
    capabilities: ["Mosaic Mode", "Blur Effect", "Block Strength", "EXIF Scrubbed"],
  },
  {
    slug: "image-watermark",
    name: "Image Watermark",
    categoryId: "images",
    tagline: "Stamp tiled or corner text",
    description:
      "Overlay diagonal tiled patterns or subtle corner text stamps cleanly in-browser.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["watermark", "stamp", "copyright", "brand"],
    formatBadge: "Image",
    capabilities: ["Tiled / Corner", "Opacity Control", "Scale & Color"],
  },
  {
    slug: "image-color-picker",
    name: "Image Color Picker",
    categoryId: "images",
    tagline: "Sample pixels & extract palettes",
    description:
      "Click any pixel to copy exact HEX, RGB, and HSL codes plus automatic dominant image colors.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["color", "eyedropper", "palette", "hex", "rgb"],
    formatBadge: "HEX / RGB",
    capabilities: ["Pixel Sampler", "Dominant Palette", "Swatch History", "CSS Vars"],
  },
  {
    slug: "image-splitter",
    name: "Image Grid Splitter",
    categoryId: "images",
    tagline: "Slice images into M×N tiles",
    description:
      "Split any image into equal grid tiles (2×2, 3×3, or custom rows & columns) and download as ZIP.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["split", "grid", "slice", "tiles", "zip"],
    formatBadge: "ZIP archive",
    capabilities: ["Custom Grid", "Presets", "ZIP Export"],
  },
  {
    slug: "exif-viewer",
    name: "EXIF & Metadata Viewer",
    categoryId: "images",
    tagline: "Inspect image segments & dimensions",
    description:
      "Inspect dimensions, MIME type, aspect ratio, and embedded EXIF/XMP/IPTC segments locally.",
    engineTarget: "Browser Native",
    accepts: ["image"],
    tags: ["exif", "metadata", "xmp", "iptc", "inspect"],
    formatBadge: "Metadata",
    capabilities: ["Segment Scan", "Dimensions", "Chain to Stripper"],
  },
  {
    slug: "image-diff",
    name: "Image Pixel Diff",
    categoryId: "images",
    tagline: "Compare two images pixel-by-pixel",
    description:
      "Highlight changed pixels between two images on a diff canvas and calculate similarity percentage.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["image", "diff", "compare", "pixel", "visual"],
    formatBadge: "Pixel Diff",
    capabilities: ["Match %", "Red Overlay", "Sample Pair"],
  },
  {
    slug: "image-border",
    name: "Rounded Corners & Border",
    categoryId: "images",
    tagline: "Round corners & frame images",
    description:
      "Apply smooth rounded corners and optional colored border padding to any image locally.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["image", "rounded", "border", "frame", "png"],
    formatBadge: "PNG",
    capabilities: ["Corner Radius", "Frame Padding", "Transparent PNG"],
  },
  {
    slug: "signature-extractor",
    name: "Signature Extractor",
    categoryId: "images",
    tagline: "Lift ink signatures to transparent PNG",
    description:
      "Extract handwritten signatures from paper photos into clean transparent PNG cutouts.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["signature", "transparent", "png", "ink", "cutout"],
    formatBadge: "PNG",
    capabilities: ["Paper Threshold", "Ink Tint", "Transparent"],
  },
  {
    slug: "remove-solid-bg",
    name: "Remove Solid Background",
    categoryId: "images",
    tagline: "Color tolerance background eraser",
    description:
      "Remove solid white or colored backdrops from logos and product photos locally.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["background", "remove", "transparent", "cutout"],
    formatBadge: "PNG",
    capabilities: ["Color Picker", "Tolerance", "Transparent PNG"],
  },
  {
    slug: "image-effects",
    name: "Image Effects & Filters",
    categoryId: "images",
    tagline: "Vignette, sepia, posterize & sketch",
    description:
      "Apply instant Canvas 2D filters including Vignette, Grayscale, Sepia, Invert, Posterize, and Ink Sketch.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["effects", "filters", "vignette", "sepia", "sketch"],
    formatBadge: "PNG",
    capabilities: ["6 Presets", "Live Preview", "Offline"],
  },
  {
    slug: "image-stitch",
    name: "Stitch Images",
    categoryId: "images",
    tagline: "Join images vertically or side-by-side",
    description:
      "Combine multiple screenshots or photos edge-to-edge with custom spacing into one PNG.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["stitch", "combine", "screenshots", "vertical", "horizontal"],
    formatBadge: "PNG",
    capabilities: ["Vertical / Horizontal", "Custom Gap", "Multi-Image"],
  },
  {
    slug: "image-base64",
    name: "Image to Base64",
    categoryId: "images",
    tagline: "Encode images to Data URI & HTML",
    description:
      "Convert any image file into a copyable Base64 Data URI or inline <img> snippet.",
    engineTarget: "Browser Native",
    accepts: ["image"],
    tags: ["base64", "data uri", "img", "encode"],
    formatBadge: "Base64",
    capabilities: ["Data URI", "<img> Snippet", "1-Click Copy"],
  },
  {
    slug: "image-ascii",
    name: "Image to ASCII Art",
    categoryId: "images",
    tagline: "Render photos as monospace ASCII",
    description:
      "Turn any photo or icon into crisp monospace ASCII text art with adjustable width.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["ascii", "art", "monospace", "text"],
    formatBadge: "ASCII",
    capabilities: ["Adjustable Width", "1-Click Copy", "Offline"],
  },
  {
    slug: "circle-crop",
    name: "Circle Crop",
    categoryId: "images",
    tagline: "Circular avatar cutout & ring PNG",
    description:
      "Crop any image into a transparent circular avatar with customizable border ring and color.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["circle", "crop", "avatar", "png", "round"],
    formatBadge: "PNG",
    capabilities: ["Circular Mask", "Ring Border", "Transparent PNG"],
  },
  {
    slug: "sprite-sheet",
    name: "Sprite Sheet Generator",
    categoryId: "images",
    tagline: "Pack sprites into PNG + CSS grid",
    description:
      "Combine multiple images into a uniform PNG sprite sheet alongside copyable CSS background-position rules.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["sprite", "sheet", "css", "icons", "grid"],
    formatBadge: "PNG + CSS",
    capabilities: ["Grid Packing", "CSS Coordinates", "PNG Export"],
  },

  // PDF
  {
    slug: "pdf-studio",
    name: "PDF Workbench",
    categoryId: "pdf",
    tagline: "Merge, split, reorder & annotate",
    description:
      "Multi-document page grid to reorganize, rotate, merge, reverse, and export PDFs client-side.",
    engineTarget: "Web Worker",
    accepts: ["pdf", "image"],
    tags: ["pdf", "merge", "split", "rotate", "pages"],
    featured: true,
    popular: true,
    formatBadge: "PDF",
    capabilities: ["Page Selection", "Rotation Step", "Merge Order", "Watermark"],
  },
  {
    slug: "pdf-sign",
    name: "Sign PDF",
    categoryId: "pdf",
    tagline: "Draw, type & place signatures",
    description:
      "Create a drawn, typed, or image signature and stamp it precisely onto any PDF page locally.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["pdf", "image"],
    tags: ["pdf", "sign", "signature", "stamp", "contract"],
    featured: true,
    popular: true,
    formatBadge: "PDF",
    capabilities: ["Draw Ink Pad", "Typed Script", "PNG Stamp", "Scale & Placement"],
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
    featured: true,
    popular: true,
    formatBadge: "PDF",
    capabilities: ["Compression Preset", "Target DPI", "Grayscale Mode"],
  },
  {
    slug: "pdf-viewer",
    name: "PDF Viewer",
    categoryId: "pdf",
    tagline: "Read, zoom & search PDFs",
    description:
      "Fast, private local PDF reader with zoom controls, page navigation, and full-text search.",
    engineTarget: "Browser Native",
    accepts: ["pdf"],
    tags: ["pdf", "view", "reader", "search", "zoom"],
    formatBadge: "PDF",
    capabilities: ["Zoom (75–200%)", "Text Search", "Page List", "Page Text Drawer"],
  },
  {
    slug: "pdf-split",
    name: "Split PDF",
    categoryId: "pdf",
    tagline: "Split by ranges or pages to ZIP",
    description:
      "Divide a PDF by custom page ranges, every N pages, or individual sheets into downloadable ZIP files.",
    engineTarget: "Web Worker",
    accepts: ["pdf"],
    tags: ["pdf", "split", "range", "zip", "pages"],
    popular: true,
    formatBadge: "ZIP archive",
    capabilities: ["Every Page", "Every N Pages", "Custom Ranges", "ZIP Export"],
  },
  {
    slug: "merge-pdf",
    name: "Merge PDF",
    categoryId: "pdf",
    tagline: "Combine multiple PDFs cleanly",
    description:
      "Drag PDF files into order and merge them offline. Each document keeps its original page order.",
    engineTarget: "Web Worker",
    accepts: ["pdf"],
    tags: ["pdf", "merge", "combine", "join"],
    popular: true,
    formatBadge: "PDF",
    capabilities: ["Multi-File Drop", "Drag to Reorder PDFs", "Clean Export"],
  },
  {
    slug: "images-to-pdf",
    name: "Images to PDF",
    categoryId: "pdf",
    tagline: "Convert PNG & JPEG into PDF",
    description:
      "Drag images left or right to arrange them, then create a PDF with one or more images per page.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["pdf", "images", "png", "jpeg", "scan"],
    formatBadge: "Image",
    capabilities: ["Multi-Image Add", "Rotate Images", "Drag to Reorder Images"],
  },
  {
    slug: "pdf-to-images",
    name: "PDF to Images",
    categoryId: "pdf",
    tagline: "Render PDF pages at custom DPI",
    description:
      "Export individual pages or ZIP bundles as high-DPI PNG, JPEG, or WebP images.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["pdf"],
    tags: ["pdf", "png", "export", "dpi"],
    popular: true,
    formatBadge: "ZIP archive",
    capabilities: ["Page Range", "Render Scale (DPI)", "Output Archive"],
  },
  {
    slug: "pdf-ocr",
    name: "Scan to Text",
    categoryId: "pdf",
    tagline: "Read scanned PDFs and images",
    description: "Recognise printed English text from scanned pages or images. Review and correct the result before saving a text file or Word document.",
    engineTarget: "Web Worker",
    accepts: ["pdf", "image"],
    tags: ["OCR", "scanned PDF", "image to text", "scan to word"],
    formatBadge: "OCR",
    capabilities: ["Page ranges", "Editable text", "TXT and DOCX"],
  },
  {
    slug: "word-to-pdf",
    name: "Word to PDF",
    categoryId: "pdf",
    tagline: "Turn a DOCX into a PDF",
    description: "Create a readable PDF from Word paragraphs, headings, tables and embedded photos. Complex layouts may reflow.",
    engineTarget: "Browser Native",
    accepts: ["docx"],
    tags: ["word to pdf", "docx to pdf"],
    formatBadge: "DOCX → PDF",
    capabilities: ["Formatted text", "Tables", "Inline photos"],
  },
  {
    slug: "pdf-to-excel",
    name: "PDF to Excel",
    categoryId: "pdf",
    tagline: "Extract tables into a workbook",
    description: "Find columns in selectable PDF text, review rows and save each detected table as an Excel worksheet.",
    engineTarget: "Browser Native",
    accepts: ["pdf"],
    tags: ["pdf to excel", "table extraction", "pdf to xlsx"],
    formatBadge: "XLSX",
    capabilities: ["Table preview", "Page selection", "Text-safe cells"],
  },
  {
    slug: "pdf-extract-images",
    name: "Extract PDF Images",
    categoryId: "pdf",
    tagline: "Save pictures embedded in a PDF",
    description: "Extract individual raster images from selected pages and download the decoded pictures as PNGs or a ZIP.",
    engineTarget: "Browser Native",
    accepts: ["pdf"],
    tags: ["extract images from pdf", "embedded images", "pdf photos"],
    formatBadge: "PNG / ZIP",
    capabilities: ["Image gallery", "Individual PNGs", "ZIP archive"],
  },
  {
    slug: "pdf-password",
    name: "PDF Password",
    categoryId: "pdf",
    tagline: "Protect or unlock a PDF",
    description: "Set an opening password or save a decrypted copy with the current password. Passwords stay in this session.",
    engineTarget: "Web Worker",
    accepts: ["pdf"],
    tags: ["protect pdf", "unlock pdf", "encrypt pdf", "pdf password"],
    formatBadge: "PDF",
    capabilities: ["Password confirmation", "Encrypted copy", "Unlock with password"],
  },
  {
    slug: "pdf-compare",
    name: "Compare PDFs",
    categoryId: "pdf",
    tagline: "Spot changes between two PDFs",
    description: "Review pages side by side with changed areas highlighted, including differences in scanned pages.",
    engineTarget: "Browser Native",
    accepts: ["pdf"],
    tags: ["compare pdf", "pdf diff", "compare documents"],
    formatBadge: "PDF × 2",
    capabilities: ["Side by side", "Change highlights", "Page navigation"],
  },
  {
    slug: "pdf-to-text",
    name: "PDF to Text & Word",
    categoryId: "pdf",
    tagline: "Convert PDF to Word, TXT or Markdown",
    description:
      "Pull selectable text cleanly from every page with search filtering, clipboard copy, and editable Word (.docx), TXT or Markdown export.",
    engineTarget: "Browser Native",
    accepts: ["pdf"],
    tags: ["pdf", "text", "extract", "docx", "word", "markdown"],
    formatBadge: "TXT / MD / DOCX",
    capabilities: ["Page Separation", "Word Count", "Search Filter", "Export .txt/.md/.docx"],
  },
  {
    slug: "pdf-organize",
    name: "Page Organizer",
    categoryId: "pdf",
    tagline: "Reorder, rotate & duplicate pages",
    description:
      "Drag page thumbnails left or right to reorder a PDF. Rotate, duplicate or remove pages locally.",
    engineTarget: "Web Worker",
    accepts: ["pdf"],
    tags: ["pdf", "organize", "reorder", "rotate", "duplicate"],
    formatBadge: "PDF",
    capabilities: ["Rotate 90°", "Duplicate Page", "Drag to Reorder Pages"],
  },
  {
    slug: "pdf-extract-delete",
    name: "Extract & Delete Pages",
    categoryId: "pdf",
    tagline: "Keep or remove selected sheets",
    description:
      "Pick odd, even, or individual pages to either extract into a new PDF or delete cleanly.",
    engineTarget: "Web Worker",
    accepts: ["pdf"],
    tags: ["pdf", "extract", "delete", "remove", "subset"],
    formatBadge: "PDF",
    capabilities: ["Odd / Even Pick", "Export Selected", "Delete Selected"],
  },
  {
    slug: "pdf-reverse",
    name: "Reverse Pages",
    categoryId: "pdf",
    tagline: "Flip page order back-to-front",
    description:
      "Instantly reverse the page sequence of any PDF document without re-encoding vectors.",
    engineTarget: "Web Worker",
    accepts: ["pdf"],
    tags: ["pdf", "reverse", "flip", "order"],
    formatBadge: "PDF",
    capabilities: ["One-Click Reverse", "Instant Preview", "Lossless Save"],
  },
  {
    slug: "pdf-metadata",
    name: "PDF Metadata Editor",
    categoryId: "pdf",
    tagline: "View, edit & strip document tags",
    description:
      "Inspect or update PDF Title, Author, Subject, and Keywords, or remove document information and XMP metadata.",
    engineTarget: "Browser Native",
    accepts: ["pdf"],
    tags: ["pdf", "metadata", "xmp", "author", "strip"],
    formatBadge: "PDF",
    capabilities: ["Edit Fields", "Remove Info & XMP", "Inspect Dates"],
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
    formatBadge: "PDF",
    capabilities: ["Redaction Color", "Flatten DPI", "Strip Metadata"],
  },
  {
    slug: "pdf-annotator",
    name: "PDF Annotator",
    categoryId: "pdf",
    tagline: "Highlight & add sticky notes",
    description:
      "Place highlight bars and sticky text notes onto PDF pages locally and export.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["pdf"],
    tags: ["pdf", "annotate", "highlight", "note"],
    formatBadge: "PDF",
    capabilities: ["Sticky Notes", "Highlight Bars", "Multi-Page"],
  },
  {
    slug: "pdf-watermark",
    name: "PDF Watermark",
    categoryId: "pdf",
    tagline: "Stamp text watermarks across pages",
    description:
      "Stamp customizable text watermarks with opacity, rotation, and color across every PDF page.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["pdf"],
    tags: ["pdf", "watermark", "stamp", "confidential"],
    formatBadge: "PDF",
    capabilities: ["Opacity", "Rotation", "Custom Color"],
  },
  {
    slug: "pdf-page-numbers",
    name: "PDF Page Numbers",
    categoryId: "pdf",
    tagline: "Add Page X of Y numbering",
    description:
      "Stamp clean page numbers in headers or footers with custom start index and corner placement.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["pdf"],
    tags: ["pdf", "page numbers", "footer", "header"],
    formatBadge: "PDF",
    capabilities: ["Page X of Y", "5 Positions", "Start Offset"],
  },
  {
    slug: "pdf-flatten",
    name: "Flatten PDF",
    categoryId: "pdf",
    tagline: "Lock fillable form fields",
    description:
      "Flatten interactive AcroForm fields into static, non-editable PDF page content.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["pdf"],
    tags: ["pdf", "flatten", "forms", "lock"],
    formatBadge: "PDF",
    capabilities: ["Form Flatten", "Static Export", "Offline"],
  },
  {
    slug: "pdf-strip-metadata",
    name: "Remove PDF Metadata",
    categoryId: "pdf",
    tagline: "Strip author, software & XMP info",
    description:
      "Remove document information, custom fields, dates and XMP metadata streams locally.",
    engineTarget: "Browser Native",
    accepts: ["pdf"],
    tags: ["pdf", "metadata", "strip", "privacy", "clean"],
    formatBadge: "PDF",
    capabilities: ["Scrub Author", "Scrub Producer", "Offline"],
  },
  {
    slug: "pdf-rotate",
    name: "Rotate Pages",
    categoryId: "pdf",
    tagline: "Turn individual pages or all of them",
    description:
      "Rotate all PDF pages or specific page ranges by 90°, 180°, or 270° clockwise.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["pdf"],
    tags: ["pdf", "rotate", "turn", "orientation"],
    formatBadge: "PDF",
    capabilities: ["90° / 180° / 270°", "All or Range", "Lossless"],
  },
  {
    slug: "pdf-duplicate",
    name: "Duplicate Pages",
    categoryId: "pdf",
    tagline: "Copy pages within a document",
    description:
      "Duplicate any page N times inline inside a PDF document without re-encoding.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["pdf"],
    tags: ["pdf", "duplicate", "copy", "pages"],
    formatBadge: "PDF",
    capabilities: ["Inline Copy", "Up to 20×", "Lossless"],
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
    popular: true,
    formatBadge: "JSON",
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
    popular: true,
    formatBadge: "CSV",
    capabilities: ["Delimiter", "Header Row", "Trim Cells", "Export Target"],
  },
  {
    slug: "yaml-json",
    name: "YAML ⇄ JSON Converter",
    categoryId: "data",
    tagline: "Convert YAML and JSON bidirectionally",
    description:
      "Parse and convert structured YAML configs to formatted JSON and back locally.",
    engineTarget: "Browser Native",
    accepts: ["json", "text"],
    tags: ["yaml", "json", "convert", "config"],
    formatBadge: "YAML / JSON",
    capabilities: ["Bidirectional", "2-Space Indent", "1-Click Copy"],
  },
  {
    slug: "json-to-ts",
    name: "JSON to TypeScript",
    categoryId: "data",
    tagline: "Infer TypeScript interfaces from JSON",
    description:
      "Generate clean TypeScript interface declarations directly from any JSON payload.",
    engineTarget: "Browser Native",
    accepts: ["json", "text"],
    tags: ["json", "typescript", "types", "interface"],
    formatBadge: "TS",
    capabilities: ["Nested Interfaces", "Arrays", "1-Click Copy"],
  },
  {
    slug: "json-flatten",
    name: "JSON Flatten & Unflatten",
    categoryId: "data",
    tagline: "Dot-notation key flatten & expand",
    description:
      "Flatten nested JSON objects into dot-notation paths and unflatten them back into structured JSON.",
    engineTarget: "Browser Native",
    accepts: ["json", "text"],
    tags: ["json", "flatten", "unflatten", "dot-path"],
    formatBadge: "JSON",
    capabilities: ["Flatten Keys", "Unflatten Keys", "1-Click Copy"],
  },
  {
    slug: "mock-data",
    name: "Mock Data Generator",
    categoryId: "data",
    tagline: "Generate JSON, CSV & SQL sample rows",
    description:
      "Create customizable mock user datasets exported cleanly as JSON, CSV, or SQL INSERT statements.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["mock", "fake", "data", "json", "csv", "sql"],
    formatBadge: "JSON / SQL",
    capabilities: ["JSON / CSV / SQL", "Up to 50 Rows", "1-Click Copy"],
  },
  {
    slug: "jsonpath-tester",
    name: "JSONPath Tester",
    categoryId: "data",
    tagline: "Query JSON paths like $.tools[*].name",
    description:
      "Evaluate dot and array-wildcard JSONPath expressions live against any JSON payload.",
    engineTarget: "Browser Native",
    accepts: ["json", "text"],
    tags: ["json", "jsonpath", "query", "filter"],
    formatBadge: "JSON",
    capabilities: ["Wildcard [*]", "Live Match", "1-Click Copy"],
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
    popular: true,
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
  {
    slug: "url-parser",
    name: "URL Parser & Encoder",
    categoryId: "developer",
    tagline: "Inspect URL parts & encode strings",
    description:
      "Parse full URLs into protocol, host, path, hash, and query parameters plus encode/decode strings.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["url", "query", "encode", "decode", "parser"],
    formatBadge: "URL",
    capabilities: ["Query Params", "URIComponent", "1-Click Copy"],
  },
  {
    slug: "sql-formatter",
    name: "SQL Formatter & Minifier",
    categoryId: "developer",
    tagline: "Format or minify SQL queries",
    description:
      "Pretty-print SQL queries with uppercase clauses or collapse them into compact single-line SQL.",
    engineTarget: "Browser Native",
    accepts: ["text", "code"],
    tags: ["sql", "format", "minify", "query"],
    formatBadge: "SQL",
    capabilities: ["Pretty Print", "Minify", "1-Click Copy"],
  },
  {
    slug: "base64-tool",
    name: "Base64 Encoder & Decoder",
    categoryId: "developer",
    tagline: "UTF-8 Base64 encode and decode",
    description:
      "Encode UTF-8 text into Base64 or decode Base64 strings back cleanly in the browser.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["base64", "encode", "decode", "utf8"],
    formatBadge: "Base64",
    capabilities: ["UTF-8 Safe", "Bidirectional", "1-Click Copy"],
  },
  {
    slug: "html-entities",
    name: "HTML Entity Escaper",
    categoryId: "developer",
    tagline: "Escape & unescape HTML characters",
    description:
      "Convert HTML reserved characters (<, >, &, quotes) to entities and back cleanly.",
    engineTarget: "Browser Native",
    accepts: ["text", "code"],
    tags: ["html", "entities", "escape", "unescape"],
    formatBadge: "HTML",
    capabilities: ["Bidirectional", "Safe Entities", "1-Click Copy"],
  },
  {
    slug: "cron-helper",
    name: "Cron Expression Helper",
    categoryId: "developer",
    tagline: "Explain cron & preview next 5 runs",
    description:
      "Translate 5-field cron expressions into plain English and preview upcoming local run timestamps.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["cron", "schedule", "time", "parser"],
    formatBadge: "CRON",
    capabilities: ["Plain English", "Next 5 Runs", "Presets"],
  },
  {
    slug: "chmod-calc",
    name: "chmod Permission Calc",
    categoryId: "developer",
    tagline: "Octal & symbolic Linux permissions",
    description:
      "Toggle owner, group, and public read/write/execute flags to compute octal (755) and symbolic permissions.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["chmod", "linux", "permissions", "octal"],
    formatBadge: "755",
    capabilities: ["Octal & Symbolic", "Interactive Grid", "Copy Command"],
  },
  {
    slug: "cidr-calc",
    name: "Subnet & CIDR Calculator",
    categoryId: "developer",
    tagline: "IPv4 network, broadcast & host range",
    description:
      "Calculate IPv4 network address, broadcast, subnet mask, usable IP range, and host count from CIDR.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["cidr", "subnet", "ip", "ipv4", "network"],
    formatBadge: "IPv4",
    capabilities: ["Net & Broadcast", "Subnet Mask", "Host Range"],
  },
  {
    slug: "curl-converter",
    name: "cURL Converter",
    categoryId: "developer",
    tagline: "Convert cURL to fetch, Axios, Python & Go",
    description:
      "Parse cURL commands into clean fetch(), Axios, Python requests, or Go HTTP code locally.",
    engineTarget: "Browser Native",
    accepts: ["text", "code"],
    tags: ["curl", "fetch", "axios", "python", "http"],
    formatBadge: "HTTP",
    capabilities: ["4 Languages", "Headers & Body", "1-Click Copy"],
  },
  {
    slug: "xml-formatter",
    name: "XML Formatter & Validator",
    categoryId: "developer",
    tagline: "Format, minify & validate XML",
    description:
      "Validate XML structure via DOMParser and pretty-print or minify XML documents locally.",
    engineTarget: "Browser Native",
    accepts: ["text", "code"],
    tags: ["xml", "format", "validate", "minify"],
    formatBadge: "XML",
    capabilities: ["DOMParser Check", "Pretty Print", "Minify"],
  },
  {
    slug: "keyboard-inspector",
    name: "Keyboard Event Inspector",
    categoryId: "developer",
    tagline: "Live key, code & modifier tester",
    description:
      "Press any key to inspect DOM KeyboardEvent key, code, keyCode, and Ctrl/Shift/Alt/Meta flags.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["keyboard", "keycode", "event", "key", "tester"],
    formatBadge: "Key",
    capabilities: ["Live Keycodes", "Modifiers", "Key Log"],
  },
  {
    slug: "semver-calc",
    name: "SemVer Calculator",
    categoryId: "developer",
    tagline: "Compare & bump semantic versions",
    description:
      "Compare two Semantic Versioning strings (A > B) and compute next patch, minor, or major bumps.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["semver", "version", "npm", "release"],
    formatBadge: "SemVer",
    capabilities: ["A vs B Compare", "Patch / Minor / Major", "Instant"],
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
    formatBadge: "Markdown",
    capabilities: ["View Split", "Block Remote Images", "Export Format"],
  },
  {
    slug: "word-counter",
    name: "Word Counter",
    categoryId: "text",
    tagline: "Words, chars, reading time & keywords",
    description:
      "Count words, characters, sentences, paragraphs, estimated reading speed, and top keyword density locally.",
    engineTarget: "Browser Native",
    accepts: ["text", "markdown"],
    tags: ["word", "character", "counter", "reading time", "seo"],
    featured: true,
    popular: true,
    formatBadge: "Text",
    capabilities: ["Word & Char Count", "Reading Time", "Keyword Frequency"],
  },
  {
    slug: "text-transform",
    name: "Case & Line Formatter",
    categoryId: "text",
    tagline: "Convert case, sort, dedupe & clean lines",
    description:
      "Transform case (Title, camel, snake, kebab), sort lines, deduplicate items, and strip HTML tags.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["case", "uppercase", "sort", "deduplicate", "lines"],
    formatBadge: "Text",
    capabilities: ["Case Convert", "Line Sort / Dedupe", "HTML Strip"],
  },
  {
    slug: "text-replace",
    name: "Text Find & Replace",
    categoryId: "text",
    tagline: "Live batch replace with regex support",
    description:
      "Run instant find-and-replace across prose with case sensitivity, whole-word matching, and regex toggles.",
    engineTarget: "Browser Native",
    accepts: ["text", "code"],
    tags: ["find", "replace", "regex", "search", "edit"],
    formatBadge: "Text",
    capabilities: ["Whole Word", "Regex Pattern", "Match Counter"],
  },
  {
    slug: "lorem-generator",
    name: "Dummy Text Generator",
    categoryId: "text",
    tagline: "Generate placeholder paragraphs & copy",
    description:
      "Create classic Latin or clean studio placeholder copy by paragraphs, sentences, or exact word counts.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["lorem", "ipsum", "placeholder", "dummy", "copy"],
    capabilities: ["Classic / Studio", "Word or Paragraph", "Markdown Headings"],
  },
  {
    slug: "text-compare",
    name: "Text Compare",
    categoryId: "text",
    tagline: "Compare two drafts side by side",
    description:
      "Highlight added and removed lines across articles or revisions with whitespace and case normalization.",
    engineTarget: "Browser Native",
    accepts: ["text", "markdown"],
    tags: ["compare", "draft", "diff", "prose", "revision"],
    formatBadge: "Diff",
    capabilities: ["Added / Removed", "Whitespace Norm", "Swap Drafts"],
  },
  {
    slug: "extract-entities",
    name: "Text Entity Extractor",
    categoryId: "text",
    tagline: "Extract emails, URLs, numbers & tags",
    description:
      "Pull unique email addresses, URLs, numbers, or hashtags out of any pasted text block in one click.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["extract", "emails", "urls", "numbers", "hashtags"],
    formatBadge: "Text",
    capabilities: ["Emails & URLs", "Deduplicated", "1-Click Copy"],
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
    formatBadge: "CSS / PNG",
    capabilities: ["Gradient Type", "Angle & Origin", "Color Stops", "PNG Resolution"],
  },
  {
    slug: "contrast-checker",
    name: "Contrast & Scale Lab",
    categoryId: "design",
    tagline: "WCAG AA/AAA ratio & 100–900 scales",
    description:
      "Verify foreground-to-background accessibility contrast ratios and generate matching 9-step tint scales.",
    engineTarget: "Browser Native",
    accepts: ["color"],
    tags: ["contrast", "wcag", "accessibility", "a11y", "palette"],
    featured: true,
    formatBadge: "WCAG",
    capabilities: ["AA / AAA Check", "Live Preview", "9-Step Scale"],
  },
  {
    slug: "color-converter",
    name: "Color Converter",
    categoryId: "design",
    tagline: "Convert HEX, RGB, HSL & OKLCH",
    description:
      "Inspect and convert any color across CSS formats alongside complementary and triadic color harmonies.",
    engineTarget: "Browser Native",
    accepts: ["color"],
    tags: ["color", "hex", "rgb", "hsl", "oklch"],
    popular: true,
    formatBadge: "OKLCH",
    capabilities: ["HEX / RGB / HSL / OKLCH", "Sliders", "Color Harmonies"],
  },
  {
    slug: "shadow-generator",
    name: "Box Shadow Studio",
    categoryId: "design",
    tagline: "Visual CSS box-shadow & radius",
    description:
      "Tune offset, blur, spread, opacity, and corner radius with curated presets and instant CSS export.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["shadow", "box-shadow", "css", "elevation", "radius"],
    formatBadge: "CSS",
    capabilities: ["Inset / Outset", "Presets", "One-Click CSS"],
  },
  {
    slug: "svg-optimizer",
    name: "SVG Optimizer",
    categoryId: "design",
    tagline: "Minify markup & preview vector output",
    description:
      "Strip XML comments, round long coordinate decimals, collapse whitespace, and shrink SVG file weight.",
    engineTarget: "Browser Native",
    accepts: ["svg"],
    tags: ["svg", "optimize", "minify", "vector", "clean"],
    formatBadge: "SVG",
    capabilities: ["Strip Comments", "Round Decimals", "currentColor"],
  },
  {
    slug: "favicon-generator",
    name: "Favicon & Icon Pack",
    categoryId: "design",
    tagline: "Export 16–512px PNG icons in a ZIP",
    description:
      "Turn any logo or custom vector badge into 16px, 32px, 64px, Apple Touch, and Android PNG favicons.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image", "svg"],
    tags: ["favicon", "icon", "pwa", "apple-touch", "zip"],
    formatBadge: "ZIP archive",
    capabilities: ["6 Icon Sizes", "Vector Badge", "ZIP & HTML Tags"],
  },
  {
    slug: "palette-extractor",
    name: "Color Palette Extractor",
    categoryId: "design",
    tagline: "Extract dominant swatches & CSS vars",
    description:
      "Extract the top 8 dominant colors from any image and copy hex codes or CSS custom properties.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["palette", "colors", "hex", "css", "swatches"],
    formatBadge: "CSS / HEX",
    capabilities: ["8 Swatches", "1-Click Copy", "CSS Variables"],
  },
  {
    slug: "glass-generator",
    name: "Glassmorphism Generator",
    categoryId: "design",
    tagline: "Frosted backdrop blur & border CSS",
    description:
      "Tune backdrop blur, card translucency, border opacity, and radius with live preview and CSS export.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["glass", "glassmorphism", "css", "blur", "ui"],
    formatBadge: "CSS",
    capabilities: ["Live Card", "Backdrop Blur", "Copy CSS"],
  },
  {
    slug: "css-clamp",
    name: "CSS clamp() Fluid Calc",
    categoryId: "design",
    tagline: "Responsive fluid font & spacing scale",
    description:
      "Generate responsive CSS clamp(min, preferred, max) rules between two viewport breakpoints.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["css", "clamp", "fluid", "typography", "responsive"],
    formatBadge: "CSS",
    capabilities: ["Viewport Slope", "rem Output", "1-Click Copy"],
  },
  {
    slug: "color-blindness",
    name: "Color Blindness Simulator",
    categoryId: "design",
    tagline: "Protanopia, Deuteranopia & Tritanopia",
    description:
      "Preview any UI screenshot or photo through color-vision deficiency matrices locally on canvas.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["accessibility", "a11y", "color blindness", "simulator"],
    formatBadge: "A11y",
    capabilities: ["4 Vision Profiles", "Canvas Preview", "PNG Export"],
  },
  {
    slug: "svg-to-png",
    name: "SVG to PNG & JSX",
    categoryId: "design",
    tagline: "Render SVG at 1×/2×/4× PNG or JSX",
    description:
      "Rasterize any SVG vector to transparent 1×, 2×, or 4× PNG or copy React-ready JSX attributes.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["svg", "text"],
    tags: ["svg", "png", "jsx", "react", "rasterize"],
    formatBadge: "PNG / JSX",
    capabilities: ["1× / 2× / 4× PNG", "React JSX", "Transparent"],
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
    featured: true,
    formatBadge: "Audio",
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
    formatBadge: "WAV",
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
    formatBadge: "Image",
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
    featured: true,
    popular: true,
    formatBadge: "GIF",
    capabilities: ["Frame Rate (FPS)", "Target Width", "Palette Tuning"],
  },
  {
    slug: "audio-recorder",
    name: "Voice & Mic Recorder",
    categoryId: "media",
    tagline: "Record audio with live level meter",
    description:
      "Capture microphone recordings locally with a live frequency meter, pause/resume, and WAV or WebM export.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["record", "microphone", "voice", "wav", "webm"],
    popular: true,
    formatBadge: "WAV / WebM",
    capabilities: ["Live Meter", "Pause / Resume", "Export WAV"],
  },
  {
    slug: "audio-merge",
    name: "Audio Merger",
    categoryId: "media",
    tagline: "Join multiple clips into one WAV",
    description:
      "Combine and reorder multiple audio tracks with optional silence gaps via Web Audio OfflineAudioContext.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["merge", "join", "concatenate", "audio", "wav"],
    formatBadge: "WAV",
    capabilities: ["Multi-Track Order", "Silence Gap", "Auto Resample"],
  },
  {
    slug: "audio-convert",
    name: "Audio Converter & Mono",
    categoryId: "media",
    tagline: "Resample Hz, mono mixdown & normalize",
    description:
      "Convert decoded audio tracks to 16–48 kHz WAV with optional mono mixdown and peak normalization.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["convert", "resample", "mono", "normalize", "wav"],
    formatBadge: "WAV",
    capabilities: ["16–48 kHz", "Stereo to Mono", "Peak Normalize"],
  },
  {
    slug: "audio-speed",
    name: "Audio Speed & Reverse",
    categoryId: "media",
    tagline: "Adjust tempo (0.5×–2×) or reverse",
    description:
      "Speed up, slow down, or reverse audio buffers completely inside your browser and save lossless WAV.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["speed", "tempo", "reverse", "backwards", "wav"],
    formatBadge: "WAV",
    capabilities: ["0.5×–2.0× Speed", "Reverse Buffer", "WAV Export"],
  },
  {
    slug: "tone-generator",
    name: "Tone & Noise Generator",
    categoryId: "media",
    tagline: "Sine/square waves, white & pink noise",
    description:
      "Synthesize test frequencies (60–2000 Hz) or white/pink ambient noise cleanly in Web Audio and save WAV.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["tone", "frequency", "hz", "white noise", "pink noise"],
    formatBadge: "WAV",
    capabilities: ["4 Waveforms", "White / Pink Noise", "WAV Export"],
  },
  {
    slug: "audio-normalize",
    name: "Audio Normalize & Fade",
    categoryId: "media",
    tagline: "Peak normalize & fade-in/out WAV",
    description:
      "Normalize quiet audio peaks to -12..0 dBFS and apply smooth fade-in and fade-out ramps.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["audio", "normalize", "fade", "volume", "wav"],
    formatBadge: "WAV",
    capabilities: ["Peak Target", "Fade In / Out", "Waveform Preview"],
  },
  {
    slug: "audio-silence-trim",
    name: "Audio Silence Remover",
    categoryId: "media",
    tagline: "Trim leading & trailing silence",
    description:
      "Automatically detect and cut quiet leading and trailing silence below a dBFS threshold.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["audio", "silence", "trim", "cut", "wav"],
    formatBadge: "WAV",
    capabilities: ["dBFS Threshold", "Waveform Seek", "WAV Export"],
  },
  {
    slug: "metronome",
    name: "Metronome & BPM Tap",
    categoryId: "media",
    tagline: "Web Audio click track & tap tempo",
    description:
      "Interactive 30–240 BPM Web Audio metronome with accented downbeats and tap-tempo detection.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["metronome", "bpm", "tempo", "music", "audio"],
    formatBadge: "BPM",
    capabilities: ["30–240 BPM", "Tap Tempo", "4/4 Visual Beat"],
  },
  {
    slug: "frequency-sweep",
    name: "Frequency Sweep & Binaural",
    categoryId: "media",
    tagline: "Audio sweeps & stereo binaural beats",
    description:
      "Synthesize linear frequency sweeps or stereo binaural beats cleanly as PCM WAV.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["sweep", "binaural", "frequency", "hz", "wav"],
    formatBadge: "WAV",
    capabilities: ["Linear Sweep", "Binaural Offset", "Waveform Preview"],
  },
  {
    slug: "dtmf-generator",
    name: "DTMF Tone Generator",
    categoryId: "media",
    tagline: "Telephone dual-tone keypad & WAV",
    description:
      "Play live ITU-T dual-tone multi-frequency keypad tones and export dial sequences as WAV.",
    engineTarget: "Browser Native",
    accepts: ["audio"],
    tags: ["dtmf", "phone", "tones", "keypad", "wav"],
    formatBadge: "WAV",
    capabilities: ["16-Key Matrix", "Sequence Player", "WAV Export"],
  },
  {
    slug: "audio-spectrogram",
    name: "Audio Spectrogram",
    categoryId: "media",
    tagline: "Visualize audio time-frequency bands",
    description:
      "Render a multi-band time-frequency spectrogram heatmap locally from any decoded audio file.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["audio"],
    tags: ["audio", "spectrogram", "frequency", "spectrum"],
    formatBadge: "Spectrum",
    capabilities: ["64×24 Bands", "Color Heatmap", "Offline"],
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
    popular: true,
    capabilities: ["Digest Algorithm", "Output Encoding (Hex/Base64)", "Expected Checksum"],
  },
  {
    slug: "password-generator",
    name: "Password Generator",
    categoryId: "security",
    tagline: "CSPRNG secrets & diceware phrases",
    description:
      "Generate high-entropy character passwords and multi-word passphrases using Web Crypto getRandomValues.",
    engineTarget: "Web Crypto",
    accepts: ["text"],
    tags: ["password", "passphrase", "entropy", "security", "random"],
    featured: true,
    popular: true,
    formatBadge: "CSPRNG",
    capabilities: ["8–64 Chars", "Diceware Words", "Entropy Meter"],
  },
  {
    slug: "uuid-generator",
    name: "UUID & API Key Gen",
    categoryId: "security",
    tagline: "Generate UUID v4, hex & Base64 tokens",
    description:
      "Create cryptographically random UUIDs, 256-bit hex strings, and prefixed API tokens in batch.",
    engineTarget: "Web Crypto",
    accepts: ["text"],
    tags: ["uuid", "guid", "token", "api-key", "random"],
    formatBadge: "UUID v4",
    capabilities: ["UUID v4", "256-bit Hex", "Base64url Secret"],
  },
  {
    slug: "exif-stripper",
    name: "Photo EXIF Stripper",
    categoryId: "security",
    tagline: "Scrub GPS & camera metadata locally",
    description:
      "Remove embedded location coordinates, camera serial tags, and XMP data from photos at full resolution.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["exif", "gps", "metadata", "privacy", "photo"],
    formatBadge: "Privacy",
    capabilities: ["Full Resolution", "GPS Scrubbed", "Clean ZIP Pack"],
  },
  {
    slug: "url-cleaner",
    name: "URL Tracking Cleaner",
    categoryId: "security",
    tagline: "Strip UTM, fbclid, gclid & si params",
    description:
      "Remove marketing and analytics query trackers cleanly from pasted URLs while keeping functional parameters.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["url", "utm", "privacy", "tracking", "strip"],
    formatBadge: "URL",
    capabilities: ["UTM Removal", "Param Audit", "Bulk URLs"],
  },
  {
    slug: "jwt-decoder",
    name: "JWT Inspector",
    categoryId: "security",
    tagline: "Decode JWT header & payload locally",
    description:
      "Inspect JSON Web Token headers and claims completely offline without sending tokens to a server.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["jwt", "token", "decode", "json", "auth"],
    formatBadge: "JWT",
    capabilities: ["Header JSON", "Payload JSON", "Offline Only"],
  },
  {
    slug: "totp-generator",
    name: "2FA TOTP Generator",
    categoryId: "security",
    tagline: "Live 6-digit Web Crypto 2FA codes",
    description:
      "Compute live HMAC-SHA1 TOTP codes with countdown timer from any Base32 secret locally.",
    engineTarget: "Web Crypto",
    accepts: ["text"],
    tags: ["totp", "2fa", "auth", "otp", "security"],
    formatBadge: "2FA",
    capabilities: ["HMAC-SHA1", "30s Countdown", "Offline Only"],
  },
  {
    slug: "keypair-generator",
    name: "Key Pair Generator",
    categoryId: "security",
    tagline: "Mint ECDSA & RSA PEM keys locally",
    description:
      "Generate ECDSA P-256 and RSA-2048 SPKI/PKCS#8 PEM key pairs strictly inside Web Crypto.",
    engineTarget: "Web Crypto",
    accepts: ["text"],
    tags: ["keypair", "ecdsa", "rsa", "pem", "crypto"],
    formatBadge: "PEM",
    capabilities: ["ECDSA P-256", "RSA-2048", "SPKI / PKCS#8"],
  },
  {
    slug: "text-redactor",
    name: "PII Text Redactor",
    categoryId: "security",
    tagline: "Mask emails, phones, IPs & cards",
    description:
      "Automatically detect and redact sensitive emails, phone numbers, IPs, and card numbers in text.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["redact", "pii", "privacy", "emails", "mask"],
    formatBadge: "Redact",
    capabilities: ["4 PII Filters", "Instant Masking", "1-Click Copy"],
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
    featured: true,
    formatBadge: "ZIP archive",
    capabilities: ["Compression Level", "Folder Structure", "Filter Pattern"],
  },
  {
    slug: "batch-rename",
    name: "Batch Rename",
    categoryId: "files",
    tagline: "Rename many files & download ZIP",
    description:
      "Apply find/replace, regex, prefixes, numbering, and case formatting across files in one ZIP.",
    engineTarget: "Web Worker",
    accepts: ["binary", "text", "image", "pdf"],
    tags: ["rename", "batch", "regex", "prefix", "zip"],
    featured: true,
    popular: true,
    formatBadge: "ZIP archive",
    capabilities: ["Regex Replace", "Case Rules", "Auto Numbering", "ZIP Bundle"],
  },
  {
    slug: "zip-extractor",
    name: "ZIP Extractor",
    categoryId: "files",
    tagline: "Browse & extract archive files",
    description:
      "Inspect contents inside any .zip archive without leaving your browser and save individual entries.",
    engineTarget: "Web Worker",
    accepts: ["zip"],
    tags: ["zip", "unzip", "extract", "browse"],
    formatBadge: "ZIP archive",
    capabilities: ["File Tree", "Text Preview", "Single Extract"],
  },
  {
    slug: "zip-creator",
    name: "ZIP Creator",
    categoryId: "files",
    tagline: "Bundle local files into a ZIP",
    description:
      "Pack multiple dropped files into a compressed .zip archive with adjustable DEFLATE levels.",
    engineTarget: "Web Worker",
    accepts: ["binary", "image", "pdf", "text"],
    tags: ["zip", "pack", "compress", "bundle"],
    formatBadge: "ZIP archive",
    capabilities: ["Level 0–9", "Multi-File Stage", "Worker Pack"],
  },
  {
    slug: "duplicate-finder",
    name: "Duplicate File Finder",
    categoryId: "files",
    tagline: "Group identical files by SHA-256",
    description:
      "Scan dropped files or folders using Web Crypto SHA-256 to spot identical copies and export unique ZIPs.",
    engineTarget: "Web Crypto",
    accepts: ["binary", "image", "pdf", "text"],
    tags: ["duplicate", "hash", "dedupe", "cleanup"],
    formatBadge: "SHA-256",
    capabilities: ["Content Hash", "Waste Bytes", "Export Unique ZIP"],
  },
  {
    slug: "folder-analyzer",
    name: "Folder Size Analyzer",
    categoryId: "files",
    tagline: "Count types & spot large files",
    description:
      "Analyze dropped directories by file extension, footprint share, and largest items locally.",
    engineTarget: "Browser Native",
    accepts: ["binary", "text"],
    tags: ["folder", "size", "analyzer", "extensions", "csv"],
    formatBadge: "CSV / Tree",
    capabilities: ["Extension Share", "Largest Files", "CSV Report"],
  },
  {
    slug: "file-compare",
    name: "File Compare",
    categoryId: "files",
    tagline: "Byte-for-byte binary comparison",
    description:
      "Compare two files with SHA-256 verification and inspect the exact byte offset where contents differ.",
    engineTarget: "Web Crypto",
    accepts: ["binary", "text"],
    tags: ["compare", "binary", "verify", "checksum"],
    formatBadge: "Binary Diff",
    capabilities: ["Byte Equality", "Diff Offset", "SHA-256 Verify"],
  },
  {
    slug: "mime-lookup",
    name: "MIME Type Lookup",
    categoryId: "files",
    tagline: "Search extensions & MIME types",
    description:
      "Bidirectional instant lookup between file extensions and standard MIME content types.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["mime", "extension", "content-type", "lookup"],
    formatBadge: "MIME",
    capabilities: ["Instant Search", "Copy Type", "25+ Formats"],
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
    popular: true,
    formatBadge: "SVG / PNG",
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
    featured: true,
    capabilities: ["Dimension Group", "Precision", "Base Reference"],
  },
  {
    slug: "percentage-calc",
    name: "Percentage & Ratio Calc",
    categoryId: "utilities",
    tagline: "Percent delta, share & aspect scaling",
    description:
      "Compute percentages, percentage growth/decline, share proportions, and locked aspect-ratio scaling.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["percentage", "ratio", "aspect", "math", "calculator"],
    featured: true,
    capabilities: ["X% of Y", "% Change", "Aspect Scaling"],
  },
  {
    slug: "date-time-calc",
    name: "Date & Timezone Calc",
    categoryId: "utilities",
    tagline: "Unix epoch, date diff & world clocks",
    description:
      "Convert Unix seconds or milliseconds to ISO dates, measure durations in days, and track global timezones.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["date", "epoch", "unix", "timestamp", "timezone"],
    formatBadge: "Epoch",
    capabilities: ["Unix Timestamp", "Date Duration", "World Clock"],
  },
  {
    slug: "focus-timer",
    name: "Stopwatch & Focus Timer",
    categoryId: "utilities",
    tagline: "Pomodoro countdown & lap stopwatch",
    description:
      "Track focused work blocks with gentle browser completion chimes or record lap splits offline.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["timer", "pomodoro", "stopwatch", "laps", "clock"],
    capabilities: ["Focus Presets", "Audio Chime", "Lap History"],
  },
  {
    slug: "number-base",
    name: "Number Base & ETA Calc",
    categoryId: "utilities",
    tagline: "DEC/HEX/BIN/OCT & transfer time",
    description:
      "Convert integers across binary, octal, decimal, and hex, plus calculate bandwidth download ETAs.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["binary", "hex", "octal", "bandwidth", "eta"],
    formatBadge: "HEX / BIN",
    capabilities: ["Base 2/8/10/16", "File Transfer ETA"],
  },
  {
    slug: "random-picker",
    name: "Random Picker & Dice",
    categoryId: "utilities",
    tagline: "Pick names, shuffle lists & roll dice",
    description:
      "Choose random winners, shuffle lists, generate ranges, and roll polyhedral dice via Web Crypto.",
    engineTarget: "Web Crypto",
    accepts: ["text"],
    tags: ["random", "picker", "dice", "shuffle", "coin"],
    capabilities: ["List Shuffler", "Number Range", "d4–d20 Dice"],
  },
  {
    slug: "finance-calc",
    name: "Compound & Loan Calc",
    categoryId: "utilities",
    tagline: "Compound growth & monthly EMI",
    description:
      "Calculate compound interest future value alongside monthly loan EMI and total interest locally.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["finance", "compound", "interest", "loan", "emi"],
    formatBadge: "Finance",
    capabilities: ["Compound Growth", "Monthly EMI", "Instant Math"],
  },
  {
    slug: "qr-scanner",
    name: "QR Code Scanner",
    categoryId: "utilities",
    tagline: "Decode QR codes from images offline",
    description:
      "Upload or test sample QR code images to decode URLs and text payloads locally via jsQR.",
    engineTarget: "Canvas / OffscreenCanvas",
    accepts: ["image"],
    tags: ["qr", "scan", "decode", "barcode", "image"],
    formatBadge: "QR",
    capabilities: ["Image Decode", "Sample QR", "1-Click Copy"],
  },
  {
    slug: "scientific-calc",
    name: "Scientific Calculator",
    categoryId: "utilities",
    tagline: "Trig, logs, powers & math history",
    description:
      "Evaluate scientific expressions with sin, cos, tan, log, ln, sqrt, powers, π, and calculation history.",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["calculator", "scientific", "trig", "math", "log"],
    formatBadge: "Math",
    capabilities: ["Trig & Logs", "Keyboard Enter", "History Tape"],
  },
  {
    slug: "number-words",
    name: "Number & Roman Converter",
    categoryId: "utilities",
    tagline: "Convert numbers to words & Roman",
    description:
      "Convert integers into English words (cheque format) and Roman numerals (I–MMMCMXCIX).",
    engineTarget: "Browser Native",
    accepts: ["text"],
    tags: ["number", "words", "roman", "cheque"],
    formatBadge: "Roman",
    capabilities: ["English Words", "Roman Numerals", "1-Click Copy"],
  },
];

export const HOME_FEATURED_SLUGS = [
  "pdf-studio",
  "image-compress",
  "zip-studio",
];

export const HOME_POPULAR_SLUGS = [
  "photo-editor",
  "pdf-compress",
  "pdf-to-images",
  "json-formatter",
  "csv-studio",
  "regex-tester",
  "hash-generator",
  "qr-studio",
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

// Only recommend workbenches that actually consume the staged value.
// Catalog "accepts" also describes tools where the user enters data manually.
export const HANDOFF_TOOLS: Record<InputKind, string[]> = {
  docx: ["word-to-pdf"],
  image: ["image-compress", "photo-editor", "image-resize", "image-convert", "circle-crop", "images-to-pdf", "pdf-ocr"],
  pdf: ["pdf-studio", "pdf-viewer", "pdf-compress", "pdf-sign", "pdf-to-images", "pdf-rotate", "pdf-to-text", "pdf-ocr", "pdf-to-excel", "pdf-extract-images", "pdf-password", "pdf-compare"],
  json: ["json-formatter", "json-to-ts", "yaml-json", "json-flatten", "jsonpath-tester", "diff-checker"],
  csv: ["csv-studio", "diff-checker", "word-counter"],
  svg: ["svg-optimizer", "svg-to-png", "image-convert"],
  markdown: ["markdown-studio", "word-counter", "text-compare"],
  code: ["diff-checker", "regex-tester", "text-compare"],
  color: ["color-converter", "gradient-lab"],
  audio: ["audio-inspector", "audio-trimmer", "audio-convert", "audio-speed", "audio-normalize", "audio-silence-trim"],
  video: ["video-frame-grab", "gif-maker"],
  zip: ["zip-extractor", "zip-studio", "hash-generator"],
  text: ["word-counter", "text-transform", "text-replace", "text-compare", "markdown-studio", "hash-generator"],
  binary: ["hash-generator", "zip-studio"],
};

function suggestedTools(kind: InputKind, label: string): ToolEntry[] {
  const slugs = label === "YAML Config" || label === "Key-Value Config"
    ? ["yaml-json", ...HANDOFF_TOOLS.code]
    : HANDOFF_TOOLS[kind];
  return slugs.map(getToolBySlug).filter((tool): tool is ToolEntry => !!tool);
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
  } else if (ext === "docx" || mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    kind = "docx";
    label = "Word Document";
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
    kind = ext === "txt" || ext === "log" || mime === "text/plain" ? "text" : "code";
    label = ext ? `${ext.toUpperCase()} File` : "Plain Text";
  }

  return {
    kind,
    label,
    summary: `${name} · ${formatBytes(file.size)}`,
    preview: `${mime || "application/octet-stream"} · Inspected locally via File API`,
    matchedTools: suggestedTools(kind, label),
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
  } else if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) {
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

  return {
    kind,
    label,
    summary: `${raw.length} chars · ${lines} ${lines === 1 ? "line" : "lines"} · ${formatBytes(bytes)}`,
    preview: trimmed.slice(0, 140) + (trimmed.length > 140 ? "…" : ""),
    matchedTools: suggestedTools(kind, label),
  };
}
