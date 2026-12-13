export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  readingMinutes: number;
  speakingMinutes: number;
  topKeywords: Array<{ word: string; count: number }>;
}

const STOP_WORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "are", "was", "were",
  "you", "your", "have", "has", "not", "but", "all", "can", "into", "will",
  "use", "using", "our", "out", "runs", "its", "more", "than", "any",
]);

export function analyzeTextMetrics(raw: string): TextStats {
  const trimmed = raw.trim();
  const wordsArr = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const words = wordsArr.length;
  const characters = raw.length;
  const charactersNoSpaces = raw.replace(/\s+/g, "").length;
  const sentences = trimmed
    ? trimmed.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 0).length
    : 0;
  const paragraphs = trimmed
    ? trimmed.split(/\r?\n\s*\r?\n/).filter((p) => p.trim().length > 0).length
    : 0;
  const lines = raw.length === 0 ? 0 : raw.split(/\r?\n/).length;

  const readingMinutes = words === 0 ? 0 : Math.max(0.1, Number((words / 225).toFixed(1)));
  const speakingMinutes = words === 0 ? 0 : Math.max(0.1, Number((words / 130).toFixed(1)));

  const freq = new Map<string, number>();
  for (const w of wordsArr) {
    const clean = w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
    if (clean.length < 3 || STOP_WORDS.has(clean)) continue;
    freq.set(clean, (freq.get(clean) ?? 0) + 1);
  }

  const topKeywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    lines,
    readingMinutes,
    speakingMinutes,
    topKeywords,
  };
}

export type TextTransformAction =
  | "upper"
  | "lower"
  | "title"
  | "sentence"
  | "camel"
  | "snake"
  | "kebab"
  | "sort-asc"
  | "sort-desc"
  | "dedupe-lines"
  | "remove-empty"
  | "trim-spaces"
  | "reverse-lines"
  | "strip-html";

export function applyTextTransform(raw: string, action: TextTransformAction): string {
  switch (action) {
    case "upper":
      return raw.toUpperCase();
    case "lower":
      return raw.toLowerCase();
    case "title":
      return raw.replace(/\w\S*/g, (txt) => txt[0].toUpperCase() + txt.slice(1).toLowerCase());
    case "sentence":
      return raw
        .toLowerCase()
        .replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
    case "camel":
      return raw
        .trim()
        .replace(/[^a-zA-Z0-9\n]+(.)/g, (_, chr: string) => chr.toUpperCase())
        .replace(/^[A-Z]/, (c) => c.toLowerCase());
    case "snake":
      return raw
        .split(/\r?\n/)
        .map((line) =>
          line
            .trim()
            .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
            .replace(/[^a-zA-Z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "")
            .toLowerCase()
        )
        .join("\n");
    case "kebab":
      return raw
        .split(/\r?\n/)
        .map((line) =>
          line
            .trim()
            .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
            .replace(/[^a-zA-Z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .toLowerCase()
        )
        .join("\n");
    case "sort-asc":
      return raw.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join("\n");
    case "sort-desc":
      return raw.split(/\r?\n/).sort((a, b) => b.localeCompare(a)).join("\n");
    case "dedupe-lines": {
      const seen = new Set<string>();
      return raw
        .split(/\r?\n/)
        .filter((line) => {
          if (seen.has(line)) return false;
          seen.add(line);
          return true;
        })
        .join("\n");
    }
    case "remove-empty":
      return raw
        .split(/\r?\n/)
        .filter((l) => l.trim().length > 0)
        .join("\n");
    case "trim-spaces":
      return raw
        .split(/\r?\n/)
        .map((l) => l.trim().replace(/\s+/g, " "))
        .join("\n");
    case "reverse-lines":
      return raw.split(/\r?\n/).reverse().join("\n");
    case "strip-html":
      return raw.replace(/<[^>]+>/g, " ").replace(/[ \t]{2,}/g, " ").trim();
  }
}

const CLASSIC_WORDS = [
  "lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit",
  "sed", "do", "eiusmod", "tempor", "incididunt", "ut", "labore", "et", "dolore",
  "magna", "aliqua", "enim", "ad", "minim", "veniam", "quis", "nostrud",
  "exercitation", "ullamco", "laboris", "nisi", "aliquip", "ex", "ea", "commodo",
  "consequat", "duis", "aute", "irure", "in", "reprehenderit", "voluptate",
  "velit", "esse", "cillum", "eu", "fugiat", "nulla", "pariatur",
];

const STUDIO_SENTENCES = [
  "Local-first execution keeps sensitive assets inside the active browser tab.",
  "Web Workers process heavy buffers without freezing scrolling or layout transitions.",
  "OffscreenCanvas renders scaled bitmaps cleanly while removing embedded EXIF metadata.",
  "Structured typography and restrained card spacing make complex utilities effortless to scan.",
  "Deterministic client crypto verifies integrity locally without calling external servers.",
  "Modular static routes load instantaneously offline once cached in browser memory.",
];

export function generateDummyCopy(options: {
  unit: "paragraphs" | "sentences" | "words";
  count: number;
  tone: "classic" | "studio";
  includeHeadings: boolean;
  seed: number;
}): string {
  const safeCount = Math.max(1, Math.min(40, options.count));

  if (options.tone === "studio") {
    if (options.unit === "sentences") {
      return Array.from({ length: safeCount }, (_, i) =>
        STUDIO_SENTENCES[(i + options.seed) % STUDIO_SENTENCES.length]
      ).join(" ");
    }
    if (options.unit === "words") {
      const pool = STUDIO_SENTENCES.join(" ").split(/\s+/);
      return Array.from({ length: safeCount }, (_, i) => pool[(i + options.seed) % pool.length]).join(" ");
    }
    return Array.from({ length: safeCount }, (_, pIdx) => {
      const s1 = STUDIO_SENTENCES[(pIdx * 2 + options.seed) % STUDIO_SENTENCES.length];
      const s2 = STUDIO_SENTENCES[(pIdx * 2 + 1 + options.seed) % STUDIO_SENTENCES.length];
      const s3 = STUDIO_SENTENCES[(pIdx * 2 + 2 + options.seed) % STUDIO_SENTENCES.length];
      const body = `${s1} ${s2} ${s3}`;
      return options.includeHeadings ? `## Section ${pIdx + 1}\n\n${body}` : body;
    }).join("\n\n");
  }

  const pickWord = (idx: number) =>
    CLASSIC_WORDS[(idx + options.seed * 7) % CLASSIC_WORDS.length];

  if (options.unit === "words") {
    return Array.from({ length: safeCount }, (_, i) => pickWord(i)).join(" ");
  }

  const makeSentence = (sIdx: number) => {
    const len = 8 + ((sIdx + options.seed) % 7);
    const words = Array.from({ length: len }, (_, w) => pickWord(sIdx * 11 + w));
    const joined = words.join(" ");
    return joined[0].toUpperCase() + joined.slice(1) + ".";
  };

  if (options.unit === "sentences") {
    return Array.from({ length: safeCount }, (_, i) => makeSentence(i)).join(" ");
  }

  return Array.from({ length: safeCount }, (_, pIdx) => {
    const body = Array.from({ length: 4 }, (_, s) => makeSentence(pIdx * 4 + s)).join(" ");
    return options.includeHeadings ? `## Heading ${pIdx + 1}\n\n${body}` : body;
  }).join("\n\n");
}
