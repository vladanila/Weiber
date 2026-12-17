export type WordLine = { columns: string[]; size: number };
type Item = { str?: string; width?: number; height?: number; transform?: number[] };

// PDF.js emits positioned runs, including synthetic whitespace. Keep source order.
export function wordLines(items: Item[]): WordLine[] {
  const lines: WordLine[] = [];
  let y = 0, right = 0;
  for (const item of items) {
    const text = item.str?.replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "").trim();
    if (!text) continue;
    const x = item.transform?.[4] ?? 0;
    const baseline = item.transform?.[5] ?? 0;
    const size = item.height || 11;
    const line = lines.at(-1);
    if (!line || Math.abs(baseline - y) > 4) {
      lines.push({ columns: [text], size });
      y = baseline;
    } else if (x - right > Math.max(16, size * 1.6)) {
      line.columns.push(text);
    } else {
      line.columns[line.columns.length - 1] += (x - right > size * .12 ? " " : "") + text;
    }
    right = x + (item.width ?? 0);
  }
  return lines;
}
