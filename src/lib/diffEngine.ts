export interface DiffOptions {
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
  normalizeJson: boolean;
}

export type DiffLineKind = "equal" | "add" | "remove";

export interface DiffLine {
  kind: DiffLineKind;
  leftNumber: number | null;
  rightNumber: number | null;
  text: string;
}

export interface DiffStats {
  added: number;
  removed: number;
  unchanged: number;
}

export interface DiffResult {
  lines: DiffLine[];
  stats: DiffStats;
  unifiedPatch: string;
  normalizedJsonApplied: boolean;
  approximate: boolean;
}

function tryNormalizeJson(raw: string): { text: string; ok: boolean } {
  try {
    const parsed = JSON.parse(raw);
    return { text: JSON.stringify(parsed, null, 2), ok: true };
  } catch {
    return { text: raw, ok: false };
  }
}

function normalizeLine(line: string, opts: DiffOptions): string {
  let out = line;
  if (opts.ignoreWhitespace) {
    out = out.trim().replace(/\s+/g, " ");
  }
  if (opts.ignoreCase) {
    out = out.toLowerCase();
  }
  return out;
}

/** Trim aligned edges before allocating the bounded longest-common-subsequence table. */
export function computeTextDiff(
  leftRaw: string,
  rightRaw: string,
  options: DiffOptions
): DiffResult {
  let leftText = leftRaw;
  let rightText = rightRaw;
  let normalizedJsonApplied = false;

  if (options.normalizeJson) {
    const l = tryNormalizeJson(leftRaw);
    const r = tryNormalizeJson(rightRaw);
    if (l.ok && r.ok) {
      leftText = l.text;
      rightText = r.text;
      normalizedJsonApplied = true;
    }
  }

  const leftLines = leftText === "" ? [] : leftText.split(/\r?\n/);
  const rightLines = rightText === "" ? [] : rightText.split(/\r?\n/);

  const m = leftLines.length;
  const n = rightLines.length;

  const lines: DiffLine[] = [];

  const a = leftLines.map((line) => normalizeLine(line, options));
  const b = rightLines.map((line) => normalizeLine(line, options));
  let i = 0;
  let j = 0;
  const equal = () => {
    lines.push({ kind: "equal", leftNumber: i + 1, rightNumber: j + 1, text: rightLines[j] });
    i++;
    j++;
  };
  const remove = () => {
    lines.push({ kind: "remove", leftNumber: i + 1, rightNumber: null, text: leftLines[i] });
    i++;
  };
  const add = () => {
    lines.push({ kind: "add", leftNumber: null, rightNumber: j + 1, text: rightLines[j] });
    j++;
  };

  while (i < m && j < n && a[i] === b[j]) equal();
  let endA = m;
  let endB = n;
  while (endA > i && endB > j && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  const height = endA - i + 1;
  const width = endB - j + 1;
  const approximate = height > 1 && width > 1 && height * width > 4_000_000;
  if (approximate) {
    // Re-align local insertions and removals without unbounded quadratic work.
    while (i < endA && j < endB) {
      if (a[i] === b[j]) {
        equal();
        continue;
      }
      let offset = 1;
      while (offset <= 64 &&
        (j + offset >= endB || b[j + offset] !== a[i]) &&
        (i + offset >= endA || a[i + offset] !== b[j])) offset++;
      if (offset > 64) {
        remove();
        add();
      } else if (j + offset < endB && b[j + offset] === a[i]) {
        for (let k = 0; k < offset; k++) add();
      } else {
        for (let k = 0; k < offset; k++) remove();
      }
    }
  } else if (height > 1 && width > 1) {
    const start = i;
    const dp = new Uint32Array(height * width);
    for (let x = height - 2; x >= 0; x--) {
      for (let y = width - 2; y >= 0; y--) {
        const index = x * width + y;
        dp[index] = a[start + x] === b[start + y]
          ? dp[index + width + 1] + 1
          : Math.max(dp[index + width], dp[index + 1]);
      }
    }
    while (i < endA && j < endB) {
      const index = (i - start) * width + j - start;
      if (a[i] === b[j]) equal();
      else if (dp[index + width] >= dp[index + 1]) remove();
      else add();
    }
  }
  while (i < endA) remove();
  while (j < endB) add();
  while (i < m) equal();

  let added = 0;
  let removed = 0;
  let unchanged = 0;
  for (const item of lines) {
    if (item.kind === "add") added += 1;
    else if (item.kind === "remove") removed += 1;
    else unchanged += 1;
  }

  const patchLines = [
    "--- a/original.txt",
    "+++ b/modified.txt",
    `@@ -1,${m} +1,${n} @@`,
    ...lines.map((l) =>
      l.kind === "add" ? `+${l.text}` : l.kind === "remove" ? `-${l.text}` : ` ${l.text}`
    ),
  ];

  return {
    lines,
    stats: { added, removed, unchanged },
    unifiedPatch: patchLines.join("\n"),
    normalizedJsonApplied,
    approximate,
  };
}
