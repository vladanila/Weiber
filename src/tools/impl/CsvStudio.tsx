"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { DraftBar } from "@/components/DraftRecovery";
import { parseSettings } from "@/components/ToolSettings";

import {
  Copy,
  Download,
  FileUp,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { DataHandoff } from "@/components/ToolChainBar";
import { copyToClipboard, downloadText, useWorkerTask } from "@/lib/browser";
import { JSON_PREVIEW_LIMIT } from "@/lib/csvEngine";
import type {
  CsvDelimiterOption,
  CsvProcessResult,
} from "@/lib/csvEngine";
import type { CsvWorkerRequest } from "@/workers/csv.worker";
import type { ToolComponentProps } from "@/tools/types";

type CsvTab = "table" | "profile" | "raw" | "json";

const SAMPLE_CSV = `tool,category,engine,latency_ms,local_only
Photo Studio,images,OffscreenCanvas,14,true
PDF Workbench,pdf,WebAssembly,38,true
JSON Lab,data,Web Worker,4,true
CSV Studio,data,Web Worker,9,true
Gradient Lab,design,Canvas 2D,6,true
Hash & Checksum,security,Web Crypto,3,true`;

export default function CsvStudio({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [rawText, setRawText] = useState<string>(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text
      : stagedInput?.mode === "file" ? "" : SAMPLE_CSV
  );
  const [activeTab, setActiveTab] = useState<CsvTab>("table");
  const [delimiter, setDelimiter] = useState<CsvDelimiterOption>("auto");
  const [hasHeader, setHasHeader] = useState(true);
  const [trimCells, setTrimCells] = useState(true);
  const [skipEmptyRows, setSkipEmptyRows] = useState(true);
  const [preserveText, setPreserveText] = useState(false);
  const [completed, setCompleted] = useState<CsvWorkerRequest | null>(null);
  const [reading, setReading] = useState(stagedInput?.mode === "file");
  const readId = useRef(0);
  const [rowQuery, setRowQuery] = useState("");
  const [sortCol, setSortCol] = useState<{ index: number; asc: boolean } | null>(
    null
  );
  const [loadedFileName, setLoadedFileName] = useState<string | null>(
    stagedInput?.mode === "file" ? stagedInput.name : null
  );
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const createCsvWorker = useCallback(
    () =>
      new Worker(new URL("../../workers/csv.worker.ts", import.meta.url)),
    []
  );
  const { status, result: parsed, error, durationMs, run, cancel } = useWorkerTask<
    CsvWorkerRequest,
    CsvProcessResult
  >(createCsvWorker);

  const loadLocalFile = useCallback(async (file: File) => {
    const id = ++readId.current;
    setReading(true);
    try {
      const content = await file.text();
      if (readId.current !== id) return;
      setRawText(content);
      setLoadedFileName(file.name);
      setSortCol(null);
      onRecordFile(file, tool.slug);
      notify(`Loaded ${file.name} into CSV Studio`, "success");
    } catch {
      if (readId.current === id) notify("Unable to read CSV file", "warn");
    } finally {
      if (readId.current === id) setReading(false);
    }
  }, [notify, onRecordFile, tool.slug]);

  useEffect(() => {
    if (!stagedInput) return;
    const timer = window.setTimeout(() => {
      if (stagedInput.file) void loadLocalFile(stagedInput.file);
      onClearStagedInput();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [stagedInput, loadLocalFile, onClearStagedInput]);

  const includeFullJson = activeTab === "json";
  const request = useMemo<CsvWorkerRequest>(() => ({
    text: rawText,
    options: { delimiter, hasHeader, trimCells, skipEmptyRows, preserveText },
    includeFullJson,
  }), [rawText, delimiter, hasHeader, trimCells, skipEmptyRows, preserveText, includeFullJson]);

  // An earlier result must not be downloadable while edits are being debounced.
  const result = !reading && completed === request ? parsed : null;
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void run(request).then(() => {
        if (active) setCompleted(request);
      }).catch(() => {});
    }, 80);
    return () => {
      active = false;
      window.clearTimeout(timer);
      cancel();
    };
  }, [request, run, cancel]);

  const filteredRows = useMemo(() => {
    if (!result) return [];
    const q = rowQuery.trim().toLowerCase();
    const list = q
      ? result.rows.filter((r) =>
          r.some((cell) => cell.toLowerCase().includes(q))
        )
      : result.rows;

    if (!sortCol) return list;
    return [...list].sort((a, b) => {
      const av = a[sortCol.index] ?? "";
      const bv = b[sortCol.index] ?? "";
      const an = Number(av);
      const bn = Number(bv);
      const cmp =
        av !== "" && bv !== "" && !Number.isNaN(an) && !Number.isNaN(bn)
          ? an - bn
          : av.localeCompare(bv);
      return sortCol.asc ? cmp : -cmp;
    });
  }, [result, rowQuery, sortCol]);

  const handleCopy = async () => {
    if (!result) return;
    const text = activeTab === "json" ? result.jsonExport : result.cleanedCsv;
    const ok = await copyToClipboard(text);
    notify(
      ok
        ? `Copied ${activeTab === "json" ? "JSON" : "CSV"} output`
        : "Copy failed",
      ok ? "success" : "warn"
    );
  };

  const handleExport = (target: "csv" | "json") => {
    if (!result) return;
    if (target === "json") {
      downloadText(result.jsonExport, "table.json", "application/json;charset=utf-8");
      notify(`Exported ${result.totalRows} rows to table.json`, "success");
    } else {
      downloadText(result.cleanedCsv, "cleaned.csv", "text/csv;charset=utf-8");
      notify("Exported cleaned.csv", "success");
    }
  };

  const delimiterLabel =
    result?.detectedDelimiter === "\t"
      ? "Tab"
      : result?.detectedDelimiter ?? ",";

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <DraftBar scope="csv-studio" value={{ rawText, delimiter, hasHeader, trimCells, skipEmptyRows, preserveText }} disabled={reading}
        parse={(raw) => parseSettings({ rawText, delimiter, hasHeader, trimCells, skipEmptyRows, preserveText }, { delimiter: ["auto", ",", "\t", ";", "|"] }, raw)}
        apply={(draft) => {
          setRawText(draft.rawText);
          setDelimiter(draft.delimiter);
          setHasHeader(draft.hasHeader);
          setTrimCells(draft.trimCells);
          setSkipEmptyRows(draft.skipEmptyRows);
          setPreserveText(draft.preserveText);
          setLoadedFileName(null);
          setRowQuery("");
          setSortCol(null);
          setActiveTab("table");
        }} />
      <input
        ref={fileRef}
        type="file"
        accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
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
          aria-label="CSV Studio views"
          className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {(
            [
              { id: "table", label: "Table" },
              { id: "profile", label: "Column Profile" },
              { id: "raw", label: "Raw Input" },
              { id: "json", label: "JSON" },
            ] as const
          ).map((tab) => (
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
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <FileUp className="size-3.5" />
            <span>Open CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              readId.current++;
              setReading(false);
              setRawText(SAMPLE_CSV);
              setLoadedFileName(null);
              setSortCol(null);
              onClearStagedInput();
              notify("Loaded sample CSV", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample</span>
          </button>

          <button
            type="button"
            disabled={!result}
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-50"
          >
            <Copy className="size-3.5 text-[var(--accent)]" />
            <span>Copy</span>
          </button>

          <button
            type="button"
            disabled={!result}
            onClick={() => handleExport(activeTab === "json" ? "json" : "csv")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Download className="size-3.5" />
            <span>{activeTab === "json" ? "Export JSON" : "Export CSV"}</span>
          </button>
        </div>
      </div>

      {result && <DataHandoff data={() => result.jsonExport} kind="json" />}
      {/* Main Content */}
      <WorkspaceSplit initial={300}>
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
          className={`min-h-[430px] border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {activeTab === "table" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={rowQuery}
                    onChange={(e) => setRowQuery(e.target.value)}
                    placeholder="Filter rows…"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
                  Showing {Math.min(filteredRows.length, 300)} of {filteredRows.length} rows
                </span>
              </div>

              {!result || result.headers.length === 0 ? (
                <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-xs text-[var(--text-muted)]">
                  {status === "running"
                    ? "Parsing CSV in Web Worker…"
                    : "Drop a CSV/TSV file or switch to Raw Input to paste rows."}
                </div>
              ) : (
                <div className="max-h-[380px] overflow-auto rounded-2xl border border-[var(--border-subtle)]">
                  <table className="w-full border-collapse text-left font-[family-name:var(--font-mono)] text-xs">
                    <thead className="sticky top-0 bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                      <tr>
                        <th className="border-b border-[var(--border-subtle)] px-3 py-2 text-[10px] text-[var(--text-muted)]">
                          #
                        </th>
                        {result.headers.map((head, idx) => (
                          <th
                            key={`${head}-${idx}`}
                            className="border-b border-[var(--border-subtle)] px-3 py-2 font-semibold"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setSortCol((prev) =>
                                  prev && prev.index === idx
                                    ? { index: idx, asc: !prev.asc }
                                    : { index: idx, asc: true }
                                )
                              }
                              className="flex items-center gap-1 hover:text-[var(--accent)]"
                            >
                              <span>{head}</span>
                              {sortCol?.index === idx && (
                                <span>{sortCol.asc ? "↑" : "↓"}</span>
                              )}
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {filteredRows.slice(0, 300).map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-[var(--bg-elevated)]/50">
                          <td className="px-3 py-2 text-[10px] text-[var(--text-muted)]">
                            {rIdx + 1}
                          </td>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="max-w-[220px] truncate px-3 py-2 text-[var(--text-primary)]"
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === "profile" && (
            <div className="grid gap-3 sm:grid-cols-2">
              {(result?.profiles ?? []).map((col) => (
                <div
                  key={col.index}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                      {col.name}
                    </span>
                    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold text-[var(--accent)]">
                      {col.inferredType}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <p className="text-[var(--text-muted)]">Filled</p>
                      <p className="font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
                        {col.nonEmptyCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)]">Empty</p>
                      <p className="font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
                        {col.emptyCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)]">Unique</p>
                      <p className="font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
                        {col.uniqueCount}
                      </p>
                    </div>
                  </div>
                  {col.minNumeric !== undefined && col.maxNumeric !== undefined && (
                    <p className="mt-2 font-[family-name:var(--font-mono)] text-[11px] text-[var(--amber)]">
                      Range: {col.minNumeric} → {col.maxNumeric}
                    </p>
                  )}
                  {col.sampleValues.length > 0 && (
                    <p className="mt-2 truncate text-[11px] text-[var(--text-muted)]">
                      Samples: {col.sampleValues.join(", ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === "raw" && (
            <div className="flex h-full flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>
                  {loadedFileName
                    ? `File: ${loadedFileName}`
                    : "Edit or paste CSV / TSV rows below"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    readId.current++;
                    setReading(false);
                    setRawText("");
                    setLoadedFileName(null);
                    onClearStagedInput();
                  }}
                  className="inline-flex items-center gap-1 hover:text-[var(--rose)]"
                >
                  <Trash2 className="size-3.5" />
                  Clear
                </button>
              </div>
              <textarea
                aria-label="Raw CSV input"
                rows={14}
                value={rawText}
                onChange={(e) => {
                  readId.current++;
                  setReading(false);
                  setRawText(e.target.value);
                }}
                className="w-full flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          )}

          {activeTab === "json" && result && (
            <p className="mb-3 text-xs text-[var(--text-secondary)]" role="status">
              Previewing {Math.min(result.totalRows, JSON_PREVIEW_LIMIT)} of {result.totalRows} rows.
              Copy and Export include all {result.totalRows} rows.
            </p>
          )}
          {activeTab === "json" && (
            <pre className="max-h-[420px] overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)]">
              {result?.jsonPreview ?? "[]"}
            </pre>
          )}
        </div>

        {/* Right Rail: Worker Metrics & Parser Options */}
        <aside className="space-y-6 bg-[var(--bg-elevated)]/40 p-5">
          <div>
            <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Dataset Metrics
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {[
                { label: "Rows", value: result ? String(result.totalRows) : "—" },
                { label: "Columns", value: result ? String(result.totalColumns) : "—" },
                { label: "Delimiter", value: delimiterLabel },
                {
                  label: "Size",
                  value: formatBytes(new Blob([rawText]).size),
                },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
                >
                  <p className="text-[11px] text-[var(--text-muted)]">{m.label}</p>
                  <p className="mt-0.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                    {m.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Parser Options
            </h2>

            <div>
              <p className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
                Delimiter
              </p>
              <div className="grid grid-cols-5 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs">
                {(
                  [
                    { id: "auto", label: "Auto" },
                    { id: ",", label: "," },
                    { id: "\t", label: "Tab" },
                    { id: ";", label: ";" },
                    { id: "|", label: "|" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDelimiter(opt.id)}
                    className={`rounded-lg py-1 font-[family-name:var(--font-mono)] font-medium transition ${
                      delimiter === opt.id
                        ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
              <span className="font-medium text-[var(--text-primary)]">
                First row is header
              </span>
              <input
                type="checkbox"
                checked={hasHeader}
                onChange={(e) => setHasHeader(e.target.checked)}
                className="size-4 accent-[var(--accent)]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
              <span className="font-medium text-[var(--text-primary)]">
                Trim cell whitespace
              </span>
              <input
                type="checkbox"
                checked={trimCells}
                onChange={(e) => setTrimCells(e.target.checked)}
                className="size-4 accent-[var(--accent)]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
              <span className="font-medium text-[var(--text-primary)]">
                Skip empty rows
              </span>
              <input
                type="checkbox"
                checked={skipEmptyRows}
                onChange={(e) => setSkipEmptyRows(e.target.checked)}
                className="size-4 accent-[var(--accent)]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-xs font-medium text-[var(--text-primary)]">
              Keep JSON values as text
              <input type="checkbox" checked={preserveText} onChange={(e) => setPreserveText(e.target.checked)}
                className="size-4 accent-[var(--accent)]" />
            </label>
          </div>
        </aside>
      </WorkspaceSplit>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span
          className={`font-medium ${
            error ? "text-[var(--rose)]" : "text-[var(--accent)]"
          }`}
        >
          {error
            ? error.replace(/^Uncaught (?:Error: )?/, "")
            : status === "running"
              ? "Parsing in background Web Worker…"
              : `Web Worker ready · ${durationMs ?? 0} ms`}
        </span>
        <span className="text-[var(--text-muted)]">
          Off-thread Web Worker · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
