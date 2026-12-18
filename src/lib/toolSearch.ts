import { TOOLS, getCategoryById, getToolBySlug, type ToolEntry } from "@/data/catalog";
import type { WeiberPrefs, Shelf } from "./storage";

type Personal = Pick<WeiberPrefs, "favorites" | "recentTools" | "rememberRecents">;

export function shortcuts(prefs: Personal) {
  const available = (slugs: string[]) => [...new Set(slugs)]
    .map(getToolBySlug).filter((tool): tool is ToolEntry => !!tool);
  return {
    pinned: available(prefs.favorites),
    recent: available(prefs.rememberRecents ? prefs.recentTools.map((item) => item.slug) : []),
  };
}

const popular = ["image-compress", "pdf-studio", "json-formatter", "audio-trimmer", "zip-studio", "word-counter"];

export function homeShelf(prefs: Personal, shelf: Shelf) {
  const { pinned, recent } = shortcuts(prefs);
  const picks = popular.map((slug) => getToolBySlug(slug)!);
  if (shelf === "popular") return picks;
  if (shelf === "pinned") return pinned.slice(0, 6);
  if (shelf === "recent") return recent.slice(0, 6);
  return [...new Set([...recent.slice(0, 1), ...pinned, ...recent, ...picks])].slice(0, 6);
}

// Phrases describe tasks people ask for, including the direction of conversions.
const phrases: Record<string, string[]> = {
  "image-compress": ["compress image", "reduce image size", "shrink image", "make image smaller", "compress jpeg", "compress png", "compress webp"],
  "image-convert": ["convert image", "jpeg to png", "png to jpeg", "image to webp", "webp to jpeg", "webp to png", "png to webp", "jpeg to webp"],
  "image-resize": ["resize image", "change dimensions", "change image resolution"],
  "image-crop": ["crop image"],
  "remove-solid-bg": ["remove background", "background remover", "transparent background"],
  "image-watermark": ["watermark image", "add logo"],
  "exif-stripper": ["remove exif", "remove metadata", "remove location", "strip gps"],
  "pdf-ocr": ["OCR", "scanned PDF", "image to text", "scan to word"],
  "word-to-pdf": ["word to pdf", "docx to pdf"],
  "pdf-to-excel": ["pdf to excel", "table extraction", "pdf to xlsx"],
  "pdf-extract-images": ["extract images from pdf", "embedded images", "pdf photos"],
  "pdf-password": ["protect pdf", "unlock pdf", "encrypt pdf", "pdf password"],
  "pdf-compare": ["compare pdf", "pdf diff", "compare documents"],
  "pdf-to-text": ["pdf to word", "pdf to docx", "editable word document", "extract text from pdf"],
  "pdf-compress": ["shrink pdf", "compress pdf", "reduce pdf size", "make pdf smaller"],
  "merge-pdf": ["merge pdf", "combine pdf", "join pdf"],
  "pdf-split": ["split pdf", "separate pdf"],
  "pdf-to-images": ["pdf to jpeg", "pdf to png", "pdf to image"],
  "images-to-pdf": ["jpeg to pdf", "png to pdf", "image to pdf"],
  "pdf-extract-delete": ["remove page from pdf", "delete pdf page", "remove pdf page", "delete pages", "remove pdf pages", "extract pages"],
  "pdf-organize": ["reorder pages", "rearrange pdf"],
  "pdf-strip-metadata": ["remove pdf metadata"],
  "pdf-page-numbers": ["number pages", "page numbers"],
  "audio-trimmer": ["cut audio", "trim audio", "cut mp3", "trim mp3", "ringtone"],
  "audio-merge": ["join audio", "combine audio"],
  "audio-convert": ["mp3 to wav"],
  "video-frame-grab": ["video screenshot", "video to image"],
  "json-formatter": ["format json", "beautify json", "pretty print json", "validate json", "json to csv"],
  "csv-studio": ["csv to json", "edit spreadsheet", "table editor"],
  "json-to-ts": ["json to typescript"],
  "text-compare": ["compare text", "text diff"],
  "word-counter": ["count words", "character count", "reading time"],
  "text-transform": ["change case", "uppercase", "lowercase"],
  "zip-extractor": ["unzip", "extract zip", "open zip"],
  "zip-creator": ["create zip", "zip files"],
  "qr-scanner": ["scan qr", "read qr"],
  "qr-studio": ["create qr", "generate qr", "make barcode"],
  "focus-timer": ["pomodoro"],
};

const aliases = new Map(Object.entries({
  jpg: "jpeg", photos: "image", photo: "image", images: "image", pic: "image", pics: "image",
  picture: "image", pictures: "image", pdfs: "pdf", song: "audio", music: "audio",
  sound: "audio", bg: "background", typescript: "ts", optimiser: "optimizer",
  colour: "color", colours: "color", colors: "color", grey: "gray",
  optimise: "optimize", normalise: "normalize", qrcode: "qr",
}));
const ignore = new Set(["how", "do", "i", "can", "a", "an", "my", "the", "please", "for", "into", "to", "of", "and"]);
function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(/ +/)
    .map((word) => aliases.get(word) ?? word).join(" ");
}

function indexTool(tool: ToolEntry) {
  const intent = (phrases[tool.slug] ?? []).map(normalize);
  const fields = [
    [tool.name, tool.slug],
    intent,
    tool.tags,
    [tool.tagline, ...tool.accepts, tool.formatBadge ?? ""],
    [tool.categoryId, getCategoryById(tool.categoryId)?.name ?? "", tool.engineTarget, ...tool.capabilities],
    [tool.description],
  ];
  const tokens = new Map<string, number>();
  fields.forEach((group, i) => {
    for (const value of group) {
      for (const word of normalize(value).split(" ")) {
        if (word && !tokens.has(word)) tokens.set(word, 48 - i * 7);
      }
    }
  });
  for (const [alias, canonical] of aliases) {
    const weight = tokens.get(canonical);
    if (weight && !tokens.has(alias)) tokens.set(alias, weight);
  }
  return { tokens, intent, title: fields[0].map(normalize) };
}
const index = new Map(TOOLS.map((tool) => [tool.slug, indexTool(tool)]));

// One insertion, deletion, replacement or adjacent transposition.
function close(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length > b.length) return close(b, a);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i) === b.slice(i + 1);
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

function match(tokens: Map<string, number>, word: string) {
  const exact = tokens.get(word);
  if (exact) return exact + 18;
  let best = 0;
  for (const [candidate, weight] of tokens) {
    if (candidate.startsWith(word)) best = Math.max(best, weight);
    else if (word.length >= 4 && candidate.includes(word)) best = Math.max(best, weight / 2);
    else if (word.length >= 4 && close(word, candidate)) best = Math.max(best, weight / 3);
  }
  return best;
}

export function searchTools(query: string, pool: ToolEntry[] = TOOLS, prefs?: Personal) {
  const q = normalize(query.slice(0, 240));
  const task = q.split(" ").filter((word) => !ignore.has(word) || word === "to" || word === "into")
    .map((word) => word === "into" ? "to" : word).join(" ");
  const words = [...new Set(q.split(" ").filter((word) => !ignore.has(word)))];
  const personal = prefs ? shortcuts(prefs) : null;
  const order = new Map<string, number>();
  if (personal) {
    for (const tool of [...personal.pinned, ...personal.recent]) {
      if (!order.has(tool.slug)) order.set(tool.slug, order.size);
    }
  }
  const priority = (slug: string) => order.get(slug) ?? order.size;
  return pool.map((tool) => {
    const { tokens, title, intent } = index.get(tool.slug)!;
    let score = 0;
    if (q) {
      if (title.includes(q)) score = 10000;
      else if (intent.includes(q) || intent.includes(task)) score = 9000;
      else {
        for (const word of words.length ? words : [q]) {
          const value = match(tokens, word);
          if (!value) return { tool, score: -1 };
          score += value;
        }
        if (title.some((label) => label.startsWith(q))) score += 55;
        if (intent.some((label) => label.startsWith(q))) score += 28;
      }
    } else if (query.trim()) score = -1;
    return { tool, score };
  }).filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score || priority(a.tool.slug) - priority(b.tool.slug))
    .map(({ tool }) => tool);
}

export function frequentTools(prefs: Personal) {
  if (!prefs.rememberRecents) return [];
  return prefs.recentTools.filter(item => (item.visits ?? 1) > 1)
    .sort((a, b) => b.visits! - a.visits!)
    .map(item => getToolBySlug(item.slug)).filter((tool): tool is ToolEntry => !!tool);
}

export const commands = [
  { slug: ">theme", name: "Switch theme", tagline: "Toggle light and dark mode", href: "" },
  { slug: ">settings", name: "Open settings", tagline: "Appearance, privacy and offline tools", href: "/settings/" },
  { slug: ">recent", name: "Open recent & pinned", tagline: "Resume drafts and find favourites", href: "/recent/" },
  { slug: ">downloads", name: "Open downloads", tagline: "A4 papers, maps and OMR answer sheets", keywords: "printable pdf ruled lined graph squared dot grid seyes Seyès French handwriting paper geography blank outline India physical political USA US America United States countries", href: "/downloads/" },
  { slug: ">workflows", name: "Browse workflows", tagline: "Multi-step tasks", href: "/workflows/" },
  { slug: ">home", name: "Go home", tagline: "Open a file or paste text", href: "/" },
  { slug: ">tools", name: "Browse all tools", tagline: "Explore categories", href: "/tools/" },
];

export function searchCommands(query: string) {
  const words = normalize(query).split(" ").filter(w => w && !ignore.has(w));
  return commands.filter(c => words.every(w => normalize(c.name + " " + c.tagline + " " + (c.keywords ?? "")).split(" ")
    .some(token => token.startsWith(w) || (w.length >= 4 && close(w, token)))));
}
