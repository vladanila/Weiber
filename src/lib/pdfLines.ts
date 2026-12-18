export type WordLine = { columns: string[]; size: number; left?: number; top?: number; starts?: number[] };
type Item = { str?: string; width?: number; height?: number; transform?: number[] };

// Text objects in a PDF may be stored by column or in drawing order.
export function wordLines(items: Item[]): WordLine[] {
  const runs = items.flatMap(item => {
    const text = item.str?.replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "").trim();
    if (!text) return [];
    const x = item.transform?.[4] ?? 0;
    const y = item.transform?.[5] ?? 0;
    return [{ text, x, y, right: x + (item.width ?? 0), size: item.height || 11 }];
  }).sort((a, b) => b.y - a.y);
  const lines: WordLine[] = [];
  for (let i = 0; i < runs.length;) {
    const start = runs[i];
    let end = i + 1;
    while (end < runs.length && start.y - runs[end].y <= Math.min(4, start.size * .35)) end++;
    const row = runs.slice(i, end).sort((a, b) => a.x - b.x);
    const columns: string[] = [], starts: number[] = [];
    let right = -Infinity, size = start.size;
    for (const run of row) {
      const gap = run.x - right;
      if (gap > Math.max(10, run.size * 1.15)) {
        columns.push(run.text);
        starts.push(run.x);
      } else {
        columns[columns.length - 1] += (gap > run.size * .12 ? " " : "") + run.text;
      }
      size = Math.max(size, run.size);
      right = run.right;
    }
    lines.push({ columns, size, left: row[0].x, top: start.y, starts });
    i = end;
  }
  return lines;
}
