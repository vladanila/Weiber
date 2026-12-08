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

/**
 * LCS line diff for background Web Worker execution.
 * Falls back cleanly on extremely large files (>2,500 lines) with line-by-line zipping
 * to prevent quadratic memory spikes.
 */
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

  if (m * n > 4_000_000) {
    const maxLen = Math.max(m, n);
    for (let i = 0; i < maxLen; i++) {
      const hasL = i < m;
      const hasR = i < n;
      if (hasL && hasR) {
        if (normalizeLine(leftLines[i], options) === normalizeLine(rightLines[i], options)) {
          lines.push({
            kind: "equal",
            leftNumber: i + 1,
            rightNumber: i + 1,
            text: rightLines[i],
          });
        } else {
          lines.push({
            kind: "remove",
            leftNumber: i + 1,
            rightNumber: null,
            text: leftLines[i],
          });
          lines.push({
            kind: "add",
            leftNumber: null,
            rightNumber: i + 1,
            text: rightLines[i],
          });
        }
      } else if (hasL) {
        lines.push({
          kind: "remove",
          leftNumber: i + 1,
          rightNumber: null,
          text: leftLines[i],
        });
      } else if (hasR) {
        lines.push({
          kind: "add",
          leftNumber: null,
          rightNumber: i + 1,
          text: rightLines[i],
        });
      }
    }
  } else {
    const leftNorm = leftLines.map((l) => normalizeLine(l, options));
    const rightNorm = rightLines.map((l) => normalizeLine(l, options));

    const width = n + 1;
    const dp = new Int32Array((m + 1) * width);

    for (let i = m - 1; i >= 0; i--) {
      const rowOffset = i * width;
      const nextRowOffset = (i + 1) * width;
      for (let j = n - 1; j >= 0; j--) {
        if (leftNorm[i] === rightNorm[j]) {
          dp[rowOffset + j] = dp[nextRowOffset + j + 1] + 1;
        } else {
          const down = dp[nextRowOffset + j];
          const right = dp[rowOffset + j + 1];
          dp[rowOffset + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (leftNorm[i] === rightNorm[j]) {
        lines.push({
          kind: "equal",
          leftNumber: i + 1,
          rightNumber: j + 1,
          text: rightLines[j],
        });
        i += 1;
        j += 1;
      } else if (dp[(i + 1) * width + j] >= dp[i * width + (j + 1)]) {
        lines.push({
          kind: "remove",
          leftNumber: i + 1,
          rightNumber: null,
          text: leftLines[i],
        });
        i += 1;
      } else {
        lines.push({
          kind: "add",
          leftNumber: null,
          rightNumber: j + 1,
          text: rightLines[j],
        });
        j += 1;
      }
    }

    while (i < m) {
      lines.push({
        kind: "remove",
        leftNumber: i + 1,
        rightNumber: null,
        text: leftLines[i],
      });
      i += 1;
    }
    while (j < n) {
      lines.push({
        kind: "add",
        leftNumber: null,
        rightNumber: j + 1,
        text: rightLines[j],
      });
      j += 1;
    }
  }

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
  };
}
