export type CsvDelimiterOption = "auto" | "," | "\t" | ";" | "|";

export interface CsvParseOptions {
  delimiter: CsvDelimiterOption;
  hasHeader: boolean;
  trimCells: boolean;
  skipEmptyRows: boolean;
  preserveText?: boolean;
}

export interface ColumnProfile {
  name: string;
  index: number;
  inferredType: "number" | "boolean" | "date" | "string" | "empty";
  nonEmptyCount: number;
  emptyCount: number;
  uniqueCount: number;
  sampleValues: string[];
  minNumeric?: number;
  maxNumeric?: number;
}

export interface CsvProcessResult {
  detectedDelimiter: string;
  headers: string[];
  rows: string[][];
  profiles: ColumnProfile[];
  totalRows: number;
  totalColumns: number;
  cleanedCsv: string;
  jsonPreview: string;
  jsonExport: string;
}

export const JSON_PREVIEW_LIMIT = 500;

function detectDelimiter(sample: string): string {
  const candidates = [",", "\t", ";", "|"];
  const firstLines = sample.split(/\r?\n/).slice(0, 8).filter((l) => l.trim().length > 0);
  if (firstLines.length === 0) return ",";

  let bestDelim = ",";
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = firstLines.map((line) => {
      let inQuotes = false;
      let hits = 0;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') inQuotes = !inQuotes;
        else if (!inQuotes && ch === delim) hits += 1;
      }
      return hits;
    });
    const avg = counts.reduce((a, b) => a + b, 0) / counts.length;
    if (avg === 0) continue;
    const consistent = counts.every((c) => c === counts[0]);
    const score = avg + (consistent ? 10 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestDelim = delim;
    }
  }
  return bestDelim;
}

export function parseDelimitedText(
  rawInput: string,
  delimiter: string,
  trimCells: boolean,
  skipEmptyRows: boolean
): string[][] {
  const text = rawInput.charCodeAt(0) === 0xfeff ? rawInput.slice(1) : rawInput;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  let afterQuote = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
          afterQuote = true;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (afterQuote && ch !== delimiter && ch !== "\r" && ch !== "\n") {
      if (trimCells && /[ \t]/.test(ch)) continue;
      throw new Error("Unexpected text after a closing quote in row " + (rows.length + 1));
    }
    afterQuote = false;
    if (ch === '"') {
      if (cell && (!trimCells || cell.trim())) {
        throw new Error("Unexpected quote in row " + (rows.length + 1));
      }
      cell = "";
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(trimCells ? cell.trim() : cell);
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(trimCells ? cell.trim() : cell);
      cell = "";
      if (!skipEmptyRows || row.some((c) => c.length > 0)) {
        rows.push(row);
      }
      row = [];
    } else {
      cell += ch;
    }
  }

  if (inQuotes) throw new Error("Unclosed quote in row " + (rows.length + 1));
  if (cell.length > 0 || row.length > 0 || afterQuote) {
    row.push(trimCells ? cell.trim() : cell);
    if (!skipEmptyRows || row.some((c) => c.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

function classifyScalar(val: string): "number" | "boolean" | "date" | "string" {
  const trimmed = val.trim();
  if (/^(true|false)$/i.test(trimmed)) return "boolean";
  // Only infer numbers whose spelling and precision survive a JSON round trip.
  const number = Number(trimmed);
  if (Number.isFinite(number) && String(number) === val &&
      (!Number.isInteger(number) || Number.isSafeInteger(number))) {
    return "number";
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed) && !Number.isNaN(Date.parse(trimmed))) {
    return "date";
  }
  return "string";
}

function escapeCsvField(val: string): string {
  if (/[",\r\n]/.test(val)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function processCsvPayload(
  rawText: string,
  options: CsvParseOptions,
  includeFullJson = true
): CsvProcessResult {
  const detectedDelimiter =
    options.delimiter === "auto"
      ? detectDelimiter(rawText)
      : options.delimiter;

  const matrix = parseDelimitedText(
    rawText,
    detectedDelimiter,
    options.trimCells,
    options.skipEmptyRows
  );

  if (matrix.length === 0) {
    return {
      detectedDelimiter,
      headers: [],
      rows: [],
      profiles: [],
      totalRows: 0,
      totalColumns: 0,
      cleanedCsv: "",
      jsonPreview: "[]",
      jsonExport: "[]",
    };
  }

  const maxCols = matrix.reduce((max, r) => Math.max(max, r.length), 0);
  const labels = options.hasHeader
    ? Array.from({ length: maxCols }, (_, idx) => {
        const rawHead = matrix[0]?.[idx]?.trim();
        return rawHead && rawHead.length > 0 ? rawHead : `column_${idx + 1}`;
      })
    : Array.from({ length: maxCols }, (_, idx) => `column_${idx + 1}`);

  // Reserve names that already exist, including names such as "name_2".
  const reserved = new Set(labels);
  const counts = new Map<string, number>();
  const headers = labels.map((label) => {
    let count = (counts.get(label) ?? 0) + 1;
    while (count > 1 && reserved.has(label + "_" + count)) count++;
    counts.set(label, count);
    return count === 1 ? label : label + "_" + count;
  });

  const rawDataRows = options.hasHeader ? matrix.slice(1) : matrix;
  const rows = rawDataRows.map((r) =>
    Array.from({ length: maxCols }, (_, idx) => r[idx] ?? "")
  );

  const profiles: ColumnProfile[] = headers.map((name, colIdx) => {
    let nonEmptyCount = 0;
    let emptyCount = 0;
    const uniqueSet = new Set<string>();
    const samples: string[] = [];
    const types = new Set<"number" | "boolean" | "date" | "string">();
    let minNumeric: number | undefined;
    let maxNumeric: number | undefined;

    for (const r of rows) {
      const val = r[colIdx] ?? "";
      if (val === "") {
        emptyCount += 1;
        continue;
      }
      nonEmptyCount += 1;
      uniqueSet.add(val);
      if (samples.length < 3 && !samples.includes(val)) {
        samples.push(val);
      }
      const t = classifyScalar(val);
      types.add(t);
      if (t === "number") {
        const n = Number(val);
        if (minNumeric === undefined || n < minNumeric) minNumeric = n;
        if (maxNumeric === undefined || n > maxNumeric) maxNumeric = n;
      }
    }

    let inferredType: ColumnProfile["inferredType"] = "empty";
    if (types.size === 1) {
      inferredType = Array.from(types)[0];
    } else if (types.size > 1) {
      inferredType = "string";
    }

    return {
      name,
      index: colIdx,
      inferredType,
      nonEmptyCount,
      emptyCount,
      uniqueCount: uniqueSet.size,
      sampleValues: samples,
      minNumeric: inferredType === "number" ? minNumeric : undefined,
      maxNumeric: inferredType === "number" ? maxNumeric : undefined,
    };
  });

  const cleanedCsv = [
    headers.map(escapeCsvField).join(","),
    ...rows.map((r) => r.map(escapeCsvField).join(",")),
  ].join("\n");

  const toRecord = (r: string[]) => {
    const obj: Record<string, string | number | boolean> = Object.create(null);
    headers.forEach((h, idx) => {
      const cell = r[idx] ?? "";
      const colType = options.preserveText ? "string" : profiles[idx]?.inferredType;
      if (colType === "number" && cell !== "") {
        obj[h] = Number(cell);
      } else if (colType === "boolean" && cell !== "") {
        obj[h] = cell.trim().toLowerCase() === "true";
      } else {
        obj[h] = cell;
      }
    });
    return obj;
  };

  const jsonPreview = JSON.stringify(rows.slice(0, JSON_PREVIEW_LIMIT).map(toRecord), null, 2);
  const jsonExport = rows.length <= JSON_PREVIEW_LIMIT
    ? jsonPreview
    : includeFullJson
      ? "[" + rows.map((row) => JSON.stringify(toRecord(row))).join(",\n") + "]"
      : "";

  return {
    detectedDelimiter,
    headers,
    rows,
    profiles,
    totalRows: rows.length,
    totalColumns: maxCols,
    cleanedCsv,
    jsonPreview,
    jsonExport,
  };
}
