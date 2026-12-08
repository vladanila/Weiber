export interface MarkdownMetrics {
  words: number;
  characters: number;
  lines: number;
  headings: number;
  readingMinutes: number;
}

export interface MarkdownRenderResult {
  html: string;
  blockedRemoteImages: number;
  metrics: MarkdownMetrics;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("../")
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const proto = parsed.protocol.toLowerCase();
    if (proto === "http:" || proto === "https:" || proto === "mailto:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function isRemoteImageUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

function replaceMarkdownTargets(
  input: string,
  isImage: boolean,
  replacer: (label: string, target: string) => string
): string {
  const prefix = isImage ? "![" : "[";
  let result = "";
  let cursor = 0;

  while (cursor < input.length) {
    const start = input.indexOf(prefix, cursor);
    if (start === -1) {
      result += input.slice(cursor);
      break;
    }

    const labelStart = start + prefix.length;
    const closeBracket = input.indexOf("]", labelStart);
    if (closeBracket === -1 || input[closeBracket + 1] !== "(") {
      result += input.slice(cursor, labelStart);
      cursor = labelStart;
      continue;
    }

    const label = input.slice(labelStart, closeBracket);
    if (label.includes("\n") || (!isImage && label === "")) {
      result += input.slice(cursor, labelStart);
      cursor = labelStart;
      continue;
    }

    const targetStart = closeBracket + 2;
    let depth = 1;
    let pos = targetStart;
    while (pos < input.length && depth > 0) {
      const ch = input[pos];
      if (ch === "\n") break;
      if (ch === "(") depth += 1;
      else if (ch === ")") depth -= 1;
      if (depth === 0) break;
      pos += 1;
    }

    if (depth !== 0 || pos === targetStart) {
      result += input.slice(cursor, labelStart);
      cursor = labelStart;
      continue;
    }

    const target = input.slice(targetStart, pos);
    result += input.slice(cursor, start) + replacer(label, target);
    cursor = pos + 1;
  }

  return result;
}

function renderInline(
  text: string,
  blockRemoteImages: boolean,
  blockedCounter: { count: number }
): string {
  // Extract inline code spans first so formatting inside `...` is preserved verbatim.
  const codePlaceholders: string[] = [];
  let working = text.replace(/`([^`]+)`/g, (_, code: string) => {
    const token = `\u0000CODE${codePlaceholders.length}\u0000`;
    codePlaceholders.push(
      `<code class="md-inline-code">${escapeHtml(code)}</code>`
    );
    return token;
  });

  working = escapeHtml(working);

  // Images: ![alt](src) — balanced-paren scanner supports URLs containing `(...)`.
  working = replaceMarkdownTargets(working, true, (alt, rawSrc) => {
    const safe = sanitizeUrl(rawSrc.replace(/&amp;/g, "&"));
    if (!safe) {
      return `<span class="md-blocked">[Blocked unsafe image: ${alt || "image"}]</span>`;
    }
    if (blockRemoteImages && isRemoteImageUrl(safe)) {
      blockedCounter.count += 1;
      return `<span class="md-blocked">[Remote image blocked: ${alt || "image"}]</span>`;
    }
    return `<img src="${escapeHtml(safe)}" alt="${alt}" loading="lazy" />`;
  });

  // Links: [label](href)
  working = replaceMarkdownTargets(working, false, (label, rawHref) => {
    const safe = sanitizeUrl(rawHref.replace(/&amp;/g, "&"));
    if (!safe) return label;
    const isExt = /^https?:\/\//i.test(safe);
    return `<a href="${escapeHtml(safe)}"${
      isExt ? ' target="_blank" rel="noopener noreferrer"' : ""
    }>${label}</a>`;
  });

  // Bold, italic, strikethrough
  working = working.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  working = working.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  working = working.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  working = working.replace(/~~([^~]+)~~/g, "<del>$1</del>");

  // Restore inline code spans
  return working.replace(/\u0000CODE(\d+)\u0000/g, (_, idx: string) => {
    return codePlaceholders[Number(idx)] ?? "";
  });
}

export function computeMarkdownMetrics(markdown: string): MarkdownMetrics {
  const trimmed = markdown.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const characters = markdown.length;
  const lines = markdown ? markdown.split(/\r?\n/).length : 0;
  const headings = (markdown.match(/^#{1,6}\s+.+/gm) ?? []).length;
  const readingMinutes = Math.max(1, Math.ceil(words / 200));

  return {
    words,
    characters,
    lines,
    headings,
    readingMinutes: words === 0 ? 0 : readingMinutes,
  };
}

export function renderSanitizedMarkdown(
  markdown: string,
  options: { blockRemoteImages: boolean }
): MarkdownRenderResult {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: string[] = [];
  const blockedCounter = { count: 0 };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (line.trim() === "") {
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^```(\w*)\s*$/);
    if (fenceMatch) {
      const lang = escapeHtml(fenceMatch[1] || "text");
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(
        `<pre data-lang="${lang}"><code>${escapeHtml(
          codeLines.join("\n")
        )}</code></pre>`
      );
      continue;
    }

    // Heading
    const headMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headMatch) {
      const level = headMatch[1].length;
      const content = renderInline(
        headMatch[2].trim(),
        options.blockRemoteImages,
        blockedCounter
      );
      blocks.push(`<h${level}>${content}</h${level}>`);
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push("<hr />");
      i += 1;
      continue;
    }

    // Blockquote
    if (line.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      const inner = renderInline(
        quoteLines.join(" "),
        options.blockRemoteImages,
        blockedCounter
      );
      blocks.push(`<blockquote><p>${inner}</p></blockquote>`);
      continue;
    }

    // GFM Table
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(lines[i + 1])
    ) {
      const splitRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());

      const headers = splitRow(line);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        bodyRows.push(splitRow(lines[i]));
        i += 1;
      }

      const ths = headers
        .map(
          (h) =>
            `<th>${renderInline(h, options.blockRemoteImages, blockedCounter)}</th>`
        )
        .join("");
      const trs = bodyRows
        .map((row) => {
          const tds = headers
            .map((_, cIdx) => {
              const cell = row[cIdx] ?? "";
              return `<td>${renderInline(
                cell,
                options.blockRemoteImages,
                blockedCounter
              )}</td>`;
            })
            .join("");
          return `<tr>${tds}</tr>`;
        })
        .join("");

      blocks.push(`<table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`);
      continue;
    }

    // Unordered / Task List
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        const rawItem = lines[i].replace(/^\s*[-*+]\s+/, "");
        const taskMatch = rawItem.match(/^\[(x|X| )\]\s+(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === "x";
          const body = renderInline(
            taskMatch[2],
            options.blockRemoteImages,
            blockedCounter
          );
          items.push(
            `<li class="md-task"><input type="checkbox" disabled ${
              checked ? "checked" : ""
            } /> <span>${body}</span></li>`
          );
        } else {
          items.push(
            `<li>${renderInline(rawItem, options.blockRemoteImages, blockedCounter)}</li>`
          );
        }
        i += 1;
      }
      blocks.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Ordered List
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const rawItem = lines[i].replace(/^\s*\d+\.\s+/, "");
        items.push(
          `<li>${renderInline(rawItem, options.blockRemoteImages, blockedCounter)}</li>`
        );
        i += 1;
      }
      blocks.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Paragraph (collect contiguous lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,6}\s+|```|>|[-*+]\s+|\d+\.\s+|(-{3,}|\*{3,}|_{3,})\s*$)/.test(
        lines[i]
      )
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    const paraText = renderInline(
      paraLines.join(" "),
      options.blockRemoteImages,
      blockedCounter
    );
    blocks.push(`<p>${paraText}</p>`);
  }

  return {
    html: blocks.join("\n"),
    blockedRemoteImages: blockedCounter.count,
    metrics: computeMarkdownMetrics(markdown),
  };
}
