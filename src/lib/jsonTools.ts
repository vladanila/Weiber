export type JsonIndent = "2" | "4" | "tab";

export interface JsonParseError {
  message: string;
  line: number | null;
  column: number | null;
}

export interface JsonParseResult {
  ok: true;
  value: unknown;
}

export interface JsonParseFailure {
  ok: false;
  error: JsonParseError;
}

export interface JsonMetrics {
  bytes: number;
  depth: number;
  keys: number;
  uniqueKeys: number;
  objects: number;
  arrays: number;
  primitives: number;
}

export interface JsonTableData {
  columns: string[];
  rows: Record<string, string>[];
}

function getLineColFromIndex(text: string, index: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(index, text.length));
  const slice = text.slice(0, clamped);
  const lines = slice.split("\n");
  return {
    line: lines.length,
    column: lines[lines.length - 1].length + 1,
  };
}

function extractSyntaxPosition(raw: string, message: string): { line: number | null; column: number | null } {
  const lineColMatch = message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (lineColMatch) {
    return {
      line: Number(lineColMatch[1]),
      column: Number(lineColMatch[2]),
    };
  }
  const posMatch = message.match(/position\s+(\d+)/i);
  if (posMatch) {
    return getLineColFromIndex(raw, Number(posMatch[1]));
  }
  return locateJsonError(raw);
}

/**
 * Deterministic cross-engine JSON token scanner so line/column diagnostics
 * remain accurate even when V8 omits byte offsets from SyntaxError.message.
 */
function locateJsonError(raw: string): { line: number; column: number } {
  let i = 0;
  let line = 1;
  let col = 1;

  const here = () => ({ line, column: col });
  const advance = (count = 1) => {
    for (let k = 0; k < count && i < raw.length; k++) {
      if (raw[i] === "\n") {
        line += 1;
        col = 1;
      } else {
        col += 1;
      }
      i += 1;
    }
  };
  const skipWs = () => {
    while (i < raw.length && (raw[i] === " " || raw[i] === "\t" || raw[i] === "\r" || raw[i] === "\n")) {
      advance();
    }
  };

  const scanString = (): { line: number; column: number } | null => {
    if (raw[i] !== '"') return here();
    advance();
    while (i < raw.length) {
      const ch = raw[i];
      if (ch === '"') {
        advance();
        return null;
      }
      if (ch === "\\") {
        advance();
        if (i >= raw.length) return here();
        const esc = raw[i];
        if (esc === "u") {
          advance();
          for (let h = 0; h < 4; h++) {
            if (i >= raw.length || !/[0-9a-fA-F]/.test(raw[i])) return here();
            advance();
          }
        } else if ('"\\/bfnrt'.includes(esc)) {
          advance();
        } else {
          return here();
        }
        continue;
      }
      if (ch.charCodeAt(0) < 0x20) return here();
      advance();
    }
    return here();
  };

  const scanNumber = (): { line: number; column: number } | null => {
    if (raw[i] === "-") advance();
    if (i >= raw.length) return here();
    if (raw[i] === "0") {
      advance();
    } else if (raw[i] >= "1" && raw[i] <= "9") {
      while (i < raw.length && raw[i] >= "0" && raw[i] <= "9") advance();
    } else {
      return here();
    }
    if (raw[i] === ".") {
      advance();
      if (i >= raw.length || raw[i] < "0" || raw[i] > "9") return here();
      while (i < raw.length && raw[i] >= "0" && raw[i] <= "9") advance();
    }
    if (raw[i] === "e" || raw[i] === "E") {
      advance();
      if (raw[i] === "+" || raw[i] === "-") advance();
      if (i >= raw.length || raw[i] < "0" || raw[i] > "9") return here();
      while (i < raw.length && raw[i] >= "0" && raw[i] <= "9") advance();
    }
    return null;
  };

  const scanValue = (): { line: number; column: number } | null => {
    skipWs();
    if (i >= raw.length) return here();
    const ch = raw[i];
    if (ch === '"') return scanString();
    if (ch === "{") {
      advance();
      skipWs();
      if (raw[i] === "}") {
        advance();
        return null;
      }
      while (i < raw.length) {
        skipWs();
        const keyErr = scanString();
        if (keyErr) return keyErr;
        skipWs();
        if (raw[i] !== ":") return here();
        advance();
        const valErr = scanValue();
        if (valErr) return valErr;
        skipWs();
        if (raw[i] === ",") {
          advance();
          continue;
        }
        if (raw[i] === "}") {
          advance();
          return null;
        }
        return here();
      }
      return here();
    }
    if (ch === "[") {
      advance();
      skipWs();
      if (raw[i] === "]") {
        advance();
        return null;
      }
      while (i < raw.length) {
        const valErr = scanValue();
        if (valErr) return valErr;
        skipWs();
        if (raw[i] === ",") {
          advance();
          continue;
        }
        if (raw[i] === "]") {
          advance();
          return null;
        }
        return here();
      }
      return here();
    }
    if (ch === "-" || (ch >= "0" && ch <= "9")) return scanNumber();
    for (const kw of ["true", "false", "null"]) {
      if (raw.startsWith(kw, i)) {
        advance(kw.length);
        return null;
      }
    }
    return here();
  };

  const err = scanValue();
  if (err) return err;
  skipWs();
  return i < raw.length ? here() : { line: 1, column: 1 };
}

export function parseJsonInput(
  raw: string,
  jsonLines: boolean
): JsonParseResult | JsonParseFailure {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: { message: "Input is empty", line: 1, column: 1 },
    };
  }

  if (jsonLines) {
    const lines = raw.split(/\r?\n/);
    const values: unknown[] = [];
    for (let i = 0; i < lines.length; i++) {
      const lineText = lines[i].trim();
      if (!lineText) continue;
      try {
        values.push(JSON.parse(lineText));
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Invalid JSON line";
        return {
          ok: false,
          error: {
            message: `Line ${i + 1}: ${msg}`,
            line: i + 1,
            column: 1,
          },
        };
      }
    }
    return { ok: true, value: values };
  }

  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid JSON";
    const { line, column } = extractSyntaxPosition(raw, message);
    return { ok: false, error: { message, line, column } };
  }
}

export function sortValueKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortValueKeys);
  }
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = Object.create(null);
    for (const key of Object.keys(record).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortValueKeys(record[key]);
    }
    return sorted;
  }
  return value;
}

export function formatJsonValue(
  value: unknown,
  options: {
    indent: JsonIndent;
    sortKeys: boolean;
    minify: boolean;
    jsonLines: boolean;
  }
): string {
  const prepared = options.sortKeys ? sortValueKeys(value) : value;
  if (options.jsonLines) {
    const items = Array.isArray(prepared) ? prepared : [prepared];
    return items.map((item) => JSON.stringify(item)).join("\n");
  }
  if (options.minify) {
    return JSON.stringify(prepared);
  }
  const space =
    options.indent === "tab" ? "\t" : options.indent === "4" ? 4 : 2;
  return JSON.stringify(prepared, null, space);
}

export function computeJsonMetrics(value: unknown, rawText: string): JsonMetrics {
  const bytes = new Blob([rawText]).size;
  const uniqueKeySet = new Set<string>();
  let maxDepth = 0;
  let keys = 0;
  let objects = 0;
  let arrays = 0;
  let primitives = 0;

  const stack: Array<{ node: unknown; depth: number }> = [{ node: value, depth: 1 }];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current.depth > maxDepth) {
      maxDepth = current.depth;
    }
    const { node } = current;
    if (Array.isArray(node)) {
      arrays += 1;
      for (let i = node.length - 1; i >= 0; i--) {
        stack.push({ node: node[i], depth: current.depth + 1 });
      }
    } else if (node !== null && typeof node === "object") {
      objects += 1;
      const entries = Object.entries(node as Record<string, unknown>);
      keys += entries.length;
      for (const [k, v] of entries) {
        uniqueKeySet.add(k);
        stack.push({ node: v, depth: current.depth + 1 });
      }
    } else {
      primitives += 1;
    }
  }

  return {
    bytes,
    depth: maxDepth,
    keys,
    uniqueKeys: uniqueKeySet.size,
    objects,
    arrays,
    primitives,
  };
}

function formatYamlScalar(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "boolean" || typeof value === "number") {
    return String(value);
  }
  const str = String(value);
  if (
    str === "" ||
    /[\n\r:#\[\]{}&*!|>'"%@`]/.test(str) ||
    /^\s|\s$/.test(str) ||
    /^(true|false|null|~|-?\d+(\.\d+)?)$/i.test(str)
  ) {
    return JSON.stringify(str);
  }
  return str;
}

export function toYamlString(value: unknown, level = 0): string {
  const pad = "  ".repeat(level);
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    return value
      .map((item) => {
        if (item !== null && typeof item === "object") {
          const isEmpty = Array.isArray(item)
            ? item.length === 0
            : Object.keys(item as object).length === 0;
          if (isEmpty) {
            return `${pad}- ${Array.isArray(item) ? "[]" : "{}"}`;
          }
          const nested = toYamlString(item, level + 1);
          const trimmed = nested.slice((level + 1) * 2);
          return `${pad}- ${trimmed}`;
        }
        return `${pad}- ${formatYamlScalar(item)}`;
      })
      .join("\n");
  }

  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return "{}";
    return entries
      .map(([k, v]) => {
        const keyOut = /^[A-Za-z_][A-Za-z0-9_-]*$/.test(k)
          ? k
          : JSON.stringify(k);
        if (v !== null && typeof v === "object") {
          const isEmpty = Array.isArray(v)
            ? v.length === 0
            : Object.keys(v as object).length === 0;
          if (isEmpty) {
            return `${pad}${keyOut}: ${Array.isArray(v) ? "[]" : "{}"}`;
          }
          return `${pad}${keyOut}:\n${toYamlString(v, level + 1)}`;
        }
        return `${pad}${keyOut}: ${formatYamlScalar(v)}`;
      })
      .join("\n");
  }

  return `${pad}${formatYamlScalar(value)}`;
}

function inferSchemaNode(value: unknown): Record<string, unknown> {
  if (value === null) return { type: "null" };
  if (typeof value === "boolean") return { type: "boolean" };
  if (typeof value === "string") return { type: "string" };
  if (typeof value === "number") {
    return { type: Number.isInteger(value) ? "integer" : "number" };
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return { type: "array" };
    const itemSchemas = value.map(inferSchemaNode);
    const uniqueTypes = Array.from(
      new Set(itemSchemas.map((s) => JSON.stringify(s)))
    ).map((s) => JSON.parse(s) as Record<string, unknown>);
    return {
      type: "array",
      items: uniqueTypes.length === 1 ? uniqueTypes[0] : { anyOf: uniqueTypes },
    };
  }
  const obj = value as Record<string, unknown>;
  const properties: Record<string, unknown> = {};
  const required = Object.keys(obj);
  for (const [k, v] of Object.entries(obj)) {
    properties[k] = inferSchemaNode(v);
  }
  return {
    type: "object",
    properties,
    ...(required.length > 0 ? { required } : {}),
  };
}

export function toJsonSchemaString(value: unknown): string {
  const schema = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    ...inferSchemaNode(value),
  };
  return JSON.stringify(schema, null, 2);
}

function cellToString(val: unknown): string {
  if (val === null) return "null";
  if (val === undefined) return "";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

export function extractTableData(value: unknown): JsonTableData | null {
  const records: Record<string, unknown>[] = [];
  if (Array.isArray(value)) {
    for (const item of value) {
      if (item !== null && typeof item === "object" && !Array.isArray(item)) {
        records.push(item as Record<string, unknown>);
      } else {
        records.push({ value: item });
      }
    }
  } else if (value !== null && typeof value === "object") {
    records.push(value as Record<string, unknown>);
  } else {
    return null;
  }

  if (records.length === 0) return null;
  const colSet = new Set<string>();
  for (const row of records) {
    for (const key of Object.keys(row)) {
      colSet.add(key);
    }
  }
  const columns = Array.from(colSet);
  if (columns.length === 0) return null;

  const rows = records.map((row) => {
    const out: Record<string, string> = {};
    for (const col of columns) {
      out[col] = col in row ? cellToString(row[col]) : "";
    }
    return out;
  });

  return { columns, rows };
}

function escapeCsvCell(val: string): string {
  if (/[",\r\n]/.test(val)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function tableToCsvString(table: JsonTableData): string {
  const header = table.columns.map(escapeCsvCell).join(",");
  const lines = table.rows.map((row) =>
    table.columns.map((col) => escapeCsvCell(row[col] ?? "")).join(",")
  );
  return [header, ...lines].join("\n");
}
export interface JsonAnalysisRequest {
  rawText: string;
  jsonLines: boolean;
  sortKeys: boolean;
}

export function analyzeJson({ rawText, jsonLines, sortKeys }: JsonAnalysisRequest) {
  const parsed = parseJsonInput(rawText, jsonLines);
  if (!parsed.ok) return { parsed, metrics: null };
  if (sortKeys) parsed.value = sortValueKeys(parsed.value);
  return { parsed, metrics: computeJsonMetrics(parsed.value, rawText) };
}
