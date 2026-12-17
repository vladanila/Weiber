"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { DraftBar } from "@/components/DraftRecovery";
import { parseSettings } from "@/components/ToolSettings";

import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FileUp,
  Minimize2,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { DataHandoff } from "@/components/ToolChainBar";
import { copyToClipboard, downloadText } from "@/lib/browser";
import {
  analyzeJson,
  extractTableData,
  formatJsonValue,
  tableToCsvString,
  toJsonSchemaString,
  toYamlString,
  type JsonIndent,
} from "@/lib/jsonTools";
import type { ToolComponentProps } from "@/tools/types";

type ViewTab = "raw" | "tree" | "table" | "yaml" | "schema" | "csv";

const DEFAULT_JSON = `{
  "studio": "Weiber",
  "mode": "local-first",
  "version": 1,
  "features": [
    "zero-uploads",
    "web-workers",
    "static-export"
  ],
  "capabilities": {
    "treeView": true,
    "yamlBridge": true,
    "schemaInference": true
  }
}`;

function JsonTreeNode({
  name,
  value,
  depth,
  onCopyPath,
}: {
  name: string | null;
  value: unknown;
  depth: number;
  onCopyPath: (text: string) => void;
}) {
  const isArray = Array.isArray(value);
  const isObject = value !== null && typeof value === "object";
  const [expanded, setExpanded] = useState(depth < 2);

  if (!isObject) {
    const colorClass =
      value === null
        ? "text-[var(--text-muted)] italic"
        : typeof value === "string"
          ? "text-[var(--accent)]"
          : typeof value === "number"
            ? "text-[var(--amber)]"
            : "text-[var(--sky)]";

    return (
      <div className="flex items-baseline gap-2 rounded px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-xs hover:bg-[var(--bg-elevated)]">
        {name !== null && (
          <span className="shrink-0 text-[var(--text-secondary)]">
            {name}:
          </span>
        )}
        <button
          type="button"
          onClick={() => onCopyPath(String(value))}
          title="Click to copy value"
          className={`truncate text-left hover:underline ${colorClass}`}
        >
          {typeof value === "string" ? JSON.stringify(value) : String(value)}
        </button>
      </div>
    );
  }

  const entries = isArray
    ? (value as unknown[]).map((item, idx) => [String(idx), item] as const)
    : Object.entries(value as Record<string, unknown>);
  const openBracket = isArray ? "[" : "{";
  const closeBracket = isArray ? "]" : "}";

  return (
    <div className="font-[family-name:var(--font-mono)] text-xs">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center gap-1.5 rounded px-1.5 py-0.5 text-left hover:bg-[var(--bg-elevated)]"
      >
        {expanded ? (
          <ChevronDown className="size-3.5 shrink-0 text-[var(--text-muted)]" />
        ) : (
          <ChevronRight className="size-3.5 shrink-0 text-[var(--text-muted)]" />
        )}
        {name !== null && (
          <span className="text-[var(--text-secondary)]">{name}:</span>
        )}
        <span className="text-[var(--text-muted)]">
          {openBracket}
          {!expanded && (
            <span className="mx-1 text-[11px] text-[var(--text-muted)]">
              {entries.length} {isArray ? "items" : "keys"}
            </span>
          )}
          {!expanded && closeBracket}
        </span>
      </button>

      {expanded && (
        <div className="ml-4 border-l border-[var(--border-subtle)] pl-2.5">
          {entries.length === 0 ? (
            <div className="px-1.5 py-0.5 text-[var(--text-muted)]">empty</div>
          ) : (
            entries.map(([k, v]) => (
              <JsonTreeNode
                key={k}
                name={isArray ? `[${k}]` : k}
                value={v}
                depth={depth + 1}
                onCopyPath={onCopyPath}
              />
            ))
          )}
          <div className="px-1.5 py-0.5 text-[var(--text-muted)]">
            {closeBracket}
          </div>
        </div>
      )}
    </div>
  );
}

export default function JsonLab({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [rawText, setRawText] = useState<string>(() => {
    if (stagedInput?.mode === "text" && stagedInput.text !== undefined) {
      return stagedInput.text;
    }
    return DEFAULT_JSON;
  });
  const [activeTab, setActiveTab] = useState<ViewTab>("raw");
  const [indent, setIndent] = useState<JsonIndent>("2");
  const [sortKeys, setSortKeys] = useState(false);
  const [jsonLines, setJsonLines] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [loadedFileName, setLoadedFileName] = useState<string | null>(
    stagedInput?.mode === "file" ? stagedInput.name : null
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const request = useMemo(() => ({ rawText, jsonLines, sortKeys }), [rawText, jsonLines, sortKeys]);
  const [analysis, setAnalysis] = useState<{
    request: typeof request;
    result: ReturnType<typeof analyzeJson>;
  } | null>(null);
  const large = rawText.length >= 64 * 1024;
  const immediate = useMemo(() => large ? null : analyzeJson(request), [large, request]);
  useEffect(() => {
    if (!large) return;
    let worker: Worker | undefined;
    const timer = window.setTimeout(() => {
      const fallback = () => setAnalysis({ request, result: analyzeJson(request) });
      try {
        worker = new Worker(new URL("../../workers/json.worker.ts", import.meta.url));
        worker.onmessage = ({ data }) => {
          setAnalysis({ request, result: data });
          worker?.terminate();
        };
        worker.onerror = () => {
          worker?.terminate();
          fallback();
        };
        worker.postMessage(request);
      } catch {
        fallback();
      }
    }, 100);
    return () => {
      window.clearTimeout(timer);
      worker?.terminate();
    };
  }, [large, request]);

  const current = immediate ?? (analysis?.request === request ? analysis.result : null);
  const parsed = useMemo(() => current?.parsed ?? { ok: false as const, error: { message: "Parsing…", line: null, column: null } }, [current]);
  const preparedValue = parsed.ok ? parsed.value : null;
  const metrics = current?.metrics ?? null;
  const tableData = useMemo(
    () => (activeTab === "table" || activeTab === "csv") && preparedValue !== null
      ? extractTableData(preparedValue) : null,
    [activeTab, preparedValue]
  );
  const yamlText = useMemo(
    () => activeTab === "yaml" && preparedValue !== null ? toYamlString(preparedValue) : "",
    [activeTab, preparedValue]
  );
  const schemaText = useMemo(
    () => activeTab === "schema" && preparedValue !== null ? toJsonSchemaString(preparedValue) : "",
    [activeTab, preparedValue]
  );
  const csvText = useMemo(() => tableData ? tableToCsvString(tableData) : "", [tableData]);

  const handleBeautify = useCallback(() => {
    if (!parsed.ok) {
      notify("Fix JSON syntax errors before formatting", "warn");
      return;
    }
    setRawText(
      formatJsonValue(parsed.value, {
        indent,
        sortKeys,
        minify: false,
        jsonLines,
      })
    );
    setActiveTab("raw");
    notify("Formatted JSON locally", "success");
  }, [indent, jsonLines, notify, parsed, sortKeys]);

  const handleMinify = useCallback(() => {
    if (!parsed.ok) {
      notify("Fix JSON syntax errors before minifying", "warn");
      return;
    }
    setRawText(
      formatJsonValue(parsed.value, {
        indent,
        sortKeys,
        minify: true,
        jsonLines,
      })
    );
    setActiveTab("raw");
    notify("Minified JSON locally", "success");
  }, [indent, jsonLines, notify, parsed, sortKeys]);

  const getActivePayload = useCallback((): {
    text: string;
    filename: string;
    mime: string;
  } => {
    if (activeTab === "yaml") {
      return { text: yamlText, filename: "data.yaml", mime: "text/yaml;charset=utf-8" };
    }
    if (activeTab === "schema") {
      return {
        text: schemaText,
        filename: "schema.json",
        mime: "application/schema+json;charset=utf-8",
      };
    }
    if (activeTab === "csv" || activeTab === "table") {
      return {
        text: csvText || rawText,
        filename: csvText ? "data.csv" : "data.json",
        mime: csvText ? "text/csv;charset=utf-8" : "application/json;charset=utf-8",
      };
    }
    const text = parsed.ok
      ? formatJsonValue(parsed.value, {
          indent,
          sortKeys,
          minify: false,
          jsonLines,
        })
      : rawText;
    return {
      text,
      filename: jsonLines ? "data.jsonl" : "data.json",
      mime: "application/json;charset=utf-8",
    };
  }, [activeTab, csvText, indent, jsonLines, parsed, rawText, schemaText, sortKeys, yamlText]);

  const handleCopy = async () => {
    if (!current) return;
    const { text } = getActivePayload();
    const ok = await copyToClipboard(text);
    notify(ok ? `Copied ${activeTab.toUpperCase()} output` : "Copy failed", ok ? "success" : "warn");
  };

  const handleExport = useCallback(() => {
    if (!current) return;
    const { text, filename, mime } = getActivePayload();
    downloadText(text, filename, mime);
    notify(`Exported ${filename}`, "success");
  }, [current, getActivePayload, notify]);

  const loadLocalFile = (file: File) => {
    onRecordFile(file, tool.slug);
    void file.text().then((content) => {
      setRawText(content);
      setLoadedFileName(file.name);
      notify(`Loaded ${file.name} locally`, "success");
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleExport();
      } else if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleBeautify();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleBeautify, handleExport]);

  const tabs: Array<{ id: ViewTab; label: string }> = [
    { id: "raw", label: "Raw" },
    { id: "tree", label: "Tree" },
    { id: "table", label: "Table" },
    { id: "yaml", label: "YAML" },
    { id: "schema", label: "Schema" },
    { id: "csv", label: "CSV" },
  ];

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <DraftBar scope="json-formatter" value={{ rawText, indent, sortKeys, jsonLines }}
        parse={(raw) => parseSettings({ rawText, indent, sortKeys, jsonLines }, { indent: ["2", "4", "tab"] }, raw)}
        apply={(draft) => {
          setRawText(draft.rawText);
          setIndent(draft.indent);
          setSortKeys(draft.sortKeys);
          setJsonLines(draft.jsonLines);
          setLoadedFileName(null);
          setActiveTab("raw");
          onClearStagedInput();
        }} />
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.jsonl,.ndjson,application/json,text/plain"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadLocalFile(f);
        }}
      />

      {/* Top Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div
          role="tablist"
          aria-label="JSON output views"
          className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <FileUp className="size-3.5" />
            <span>Open</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRawText(DEFAULT_JSON);
              setLoadedFileName(null);
              onClearStagedInput();
              notify("Loaded sample JSON", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <Copy className="size-3.5 text-[var(--accent)]" />
            <span>Copy</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          >
            <Download className="size-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {current && csvText && <DataHandoff data={() => csvText} kind="csv" />}
      {/* Main 2-Column Workspace */}
      <WorkspaceSplit initial={300}>
        {/* Editor / View Surface */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) loadLocalFile(f);
          }}
          className={`min-h-[440px] border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {activeTab === "raw" ? (
            <div className="flex h-full flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span>
                  {loadedFileName
                    ? `File: ${loadedFileName}`
                    : stagedInput?.mode === "text"
                      ? `Handoff: ${stagedInput.name}`
                      : "Paste JSON, drop a .json file, or edit below"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRawText("");
                    setLoadedFileName(null);
                    onClearStagedInput();
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
                >
                  <Trash2 className="size-3.5" />
                  Clear
                </button>
              </div>

              <textarea
                aria-label="JSON source editor"
                spellCheck={false}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste or drop JSON here…"
                className="min-h-[380px] w-full flex-1 resize-y rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          ) : !current ? (
            <p role="status">Parsing in background…</p>
          ) : !parsed.ok ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-[var(--rose)]/40 bg-[var(--rose)]/5 p-6 text-center">
              <AlertCircle className="size-8 text-[var(--rose)]" />
              <p className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                Cannot render {activeTab.toUpperCase()} view while JSON has syntax errors
              </p>
              <p className="mt-1 font-[family-name:var(--font-mono)] text-xs text-[var(--rose)]">
                {parsed.error.line ? `Line ${parsed.error.line}, Col ${parsed.error.column}: ` : ""}
                {parsed.error.message}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("raw")}
                className="mt-4 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
              >
                Return to Raw editor
              </button>
            </div>
          ) : activeTab === "tree" ? (
            <div className="max-h-[420px] overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
              <JsonTreeNode
                name="root"
                value={preparedValue}
                depth={0}
                onCopyPath={(val) => {
                  void copyToClipboard(val).then((ok) => {
                    if (ok) notify("Copied node value", "success");
                  });
                }}
              />
            </div>
          ) : activeTab === "table" ? (
            tableData ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>
                    {tableData.rows.length} rows × {tableData.columns.length} columns
                  </span>
                </div>
                <div className="max-h-[390px] overflow-auto rounded-2xl border border-[var(--border-subtle)]">
                  <table className="w-full border-collapse text-left font-[family-name:var(--font-mono)] text-xs">
                    <thead className="sticky top-0 bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                      <tr>
                        {tableData.columns.map((col) => (
                          <th
                            key={col}
                            className="border-b border-[var(--border-subtle)] px-3 py-2 font-semibold"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {tableData.rows.slice(0, 200).map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-[var(--bg-elevated)]/50">
                          {tableData.columns.map((col) => (
                            <td
                              key={col}
                              className="max-w-[220px] truncate px-3 py-2 text-[var(--text-primary)]"
                            >
                              {row[col]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[360px] items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-6 text-xs text-[var(--text-muted)]">
                Provide a JSON object or array of objects to view as a table.
              </div>
            )
          ) : (
            <pre className="max-h-[420px] overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)]">
              {activeTab === "yaml"
                ? yamlText
                : activeTab === "schema"
                  ? schemaText
                  : csvText || "No tabular rows to export as CSV."}
            </pre>
          )}
        </div>

        {/* Right Controls & Metrics Sidebar */}
        <aside className="flex flex-col justify-between gap-6 bg-[var(--bg-elevated)]/40 p-5">
          <div className="space-y-6">
            {/* Document Metrics */}
            <div>
              <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Document Metrics
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {[
                  {
                    label: "Size",
                    value: formatBytes(new Blob([rawText]).size),
                  },
                  {
                    label: "Depth",
                    value: metrics ? String(metrics.depth) : "—",
                  },
                  {
                    label: "Keys",
                    value: metrics
                      ? `${metrics.keys} (${metrics.uniqueKeys} uniq)`
                      : "—",
                  },
                  {
                    label: "Objects",
                    value: metrics ? String(metrics.objects) : "—",
                  },
                  {
                    label: "Arrays",
                    value: metrics ? String(metrics.arrays) : "—",
                  },
                  {
                    label: "Values",
                    value: metrics ? String(metrics.primitives) : "—",
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
                  >
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {stat.label}
                    </p>
                    <p className="mt-0.5 truncate font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Formatting Controls */}
            <div className="space-y-4">
              <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Formatting
              </h2>

              <div>
                <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                  Indentation
                </p>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs">
                  {(
                    [
                      { id: "2", label: "2 spaces" },
                      { id: "4", label: "4 spaces" },
                      { id: "tab", label: "Tab" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIndent(opt.id)}
                      className={`rounded-lg py-1.5 font-medium transition ${
                        indent === opt.id
                          ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  Sort keys alphabetically
                </span>
                <input
                  type="checkbox"
                  checked={sortKeys}
                  onChange={(e) => setSortKeys(e.target.checked)}
                  className="size-4 accent-[var(--accent)]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  JSON Lines (NDJSON)
                </span>
                <input
                  type="checkbox"
                  checked={jsonLines}
                  onChange={(e) => setJsonLines(e.target.checked)}
                  className="size-4 accent-[var(--accent)]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleBeautify}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                >
                  <Wand2 className="size-3.5" />
                  Beautify
                </button>
                <button
                  type="button"
                  onClick={handleMinify}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  <Minimize2 className="size-3.5" />
                  Minify
                </button>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[var(--text-muted)]">
            Shortcuts: Ctrl+Enter beautify · Ctrl+S export
          </p>
        </aside>
      </WorkspaceSplit>

      {/* Live Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        {!current ? <span role="status">Parsing in background…</span> : parsed.ok ? (
          <div className="flex items-center gap-2 text-[var(--accent)]">
            <CheckCircle2 className="size-3.5" />
            <span className="font-medium">
              Valid {jsonLines ? "JSON Lines" : "JSON"} ·{" "}
              {formatBytes(new Blob([rawText]).size)}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[var(--rose)]">
            <AlertCircle className="size-3.5" />
            <span className="font-medium">
              Syntax error
              {parsed.error.line
                ? ` (Line ${parsed.error.line}, Col ${parsed.error.column})`
                : ""}
              : {parsed.error.message}
            </span>
          </div>
        )}
        <span className="text-[var(--text-muted)]">
          Runs strictly in this browser · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
