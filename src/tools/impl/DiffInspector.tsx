"use client";

import { DraftBar } from "@/components/DraftRecovery";
import { parseSettings } from "@/components/ToolSettings";

import {
  ArrowLeftRight,
  Copy,
  Download,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { copyToClipboard, downloadText, useWorkerTask } from "@/lib/browser";
import type { DiffOptions, DiffResult } from "@/lib/diffEngine";
import type { DiffWorkerRequest } from "@/workers/diff.worker";
import type { ToolComponentProps } from "@/tools/types";

type DiffViewMode = "unified" | "split" | "patch";

const SAMPLE_LEFT = `{
  "name": "weiber",
  "runtime": "main-thread",
  "tools": [
    "json-formatter",
    "gradient-lab"
  ],
  "offline": false
}`;

const SAMPLE_RIGHT = `{
  "name": "weiber",
  "runtime": "web-worker",
  "tools": [
    "json-formatter",
    "gradient-lab",
    "csv-studio",
    "diff-checker"
  ],
  "offline": true
}`;

export default function DiffInspector({
  stagedInput,
  onClearStagedInput,
  notify,
}: ToolComponentProps) {
  const [leftText, setLeftText] = useState<string>(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text
      : SAMPLE_LEFT
  );
  const [rightText, setRightText] = useState<string>(SAMPLE_RIGHT);
  const [viewMode, setViewMode] = useState<DiffViewMode>("unified");
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [normalizeJson, setNormalizeJson] = useState(false);

  const createDiffWorker = useCallback(
    () =>
      new Worker(new URL("../../workers/diff.worker.ts", import.meta.url)),
    []
  );
  const { status, result, error, durationMs, run, cancel } = useWorkerTask<
    DiffWorkerRequest,
    DiffResult
  >(createDiffWorker);

  useEffect(() => {
    if (stagedInput?.mode !== "file" || !stagedInput.file) return;
    let active = true;
    void stagedInput.file.text().then((content) => {
      if (active) setLeftText(content);
    });
    return () => {
      active = false;
    };
  }, [stagedInput]);

  useEffect(() => {
    const options: DiffOptions = {
      ignoreWhitespace,
      ignoreCase,
      normalizeJson,
    };
    const timer = window.setTimeout(() => {
      void run({ left: leftText, right: rightText, options }).catch(() => {});
    }, 80);
    return () => {
      window.clearTimeout(timer);
      cancel();
    };
  }, [
    leftText,
    rightText,
    ignoreWhitespace,
    ignoreCase,
    normalizeJson,
    run,
    cancel,
  ]);

  const handleCopyPatch = async () => {
    if (!result) return;
    const ok = await copyToClipboard(result.unifiedPatch);
    notify(ok ? "Copied unified patch" : "Copy failed", ok ? "success" : "warn");
  };

  const handleExportPatch = () => {
    if (!result) return;
    downloadText(result.unifiedPatch, "changes.diff", "text/plain;charset=utf-8");
    notify("Exported changes.diff", "success");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <DraftBar scope="diff-checker" value={{ leftText, rightText, ignoreCase, ignoreWhitespace, normalizeJson, viewMode }}
        parse={(raw) => parseSettings({ leftText, rightText, ignoreCase, ignoreWhitespace, normalizeJson, viewMode }, { viewMode: ["unified", "split", "patch"] }, raw)}
        apply={(draft) => {
          setLeftText(draft.leftText);
          setRightText(draft.rightText);
          setIgnoreCase(draft.ignoreCase);
          setIgnoreWhitespace(draft.ignoreWhitespace);
          setNormalizeJson(draft.normalizeJson);
          setViewMode(draft.viewMode);
        }} />
      {/* Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div
          role="tablist"
          aria-label="Diff view mode"
          className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {(
            [
              { id: "unified", label: "Unified" },
              { id: "split", label: "Split" },
              { id: "patch", label: "Patch" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={viewMode === tab.id}
              onClick={() => setViewMode(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === tab.id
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
            onClick={() => {
              setLeftText(rightText);
              setRightText(leftText);
              notify("Swapped original & modified", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeftRight className="size-3.5" />
            <span>Swap</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setLeftText(SAMPLE_LEFT);
              setRightText(SAMPLE_RIGHT);
              onClearStagedInput();
              notify("Loaded sample diff", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample</span>
          </button>

          <button
            type="button"
            disabled={!result}
            onClick={() => void handleCopyPatch()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-50"
          >
            <Copy className="size-3.5 text-[var(--accent)]" />
            <span>Copy Patch</span>
          </button>

          <button
            type="button"
            disabled={!result}
            onClick={handleExportPatch}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Download className="size-3.5" />
            <span>Export .diff</span>
          </button>
        </div>
      </div>

      {/* Options & Stats Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 px-4 py-2.5 text-xs sm:px-6">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex cursor-pointer items-center gap-1.5 text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={ignoreWhitespace}
              onChange={(e) => setIgnoreWhitespace(e.target.checked)}
              className="size-3.5 accent-[var(--accent)]"
            />
            <span>Ignore whitespace</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={ignoreCase}
              onChange={(e) => setIgnoreCase(e.target.checked)}
              className="size-3.5 accent-[var(--accent)]"
            />
            <span>Ignore case</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={normalizeJson}
              onChange={(e) => setNormalizeJson(e.target.checked)}
              className="size-3.5 accent-[var(--accent)]"
            />
            <span>Normalize JSON</span>
          </label>
        </div>

        <div className="flex items-center gap-3 font-[family-name:var(--font-mono)] text-xs">
          <span className="text-[var(--accent)]">
            +{result?.stats.added ?? 0} added
          </span>
          <span className="text-[var(--rose)]">
            -{result?.stats.removed ?? 0} removed
          </span>
          <span className="text-[var(--text-muted)]">
            {result?.stats.unchanged ?? 0} unchanged
          </span>
          {result?.approximate && <span className="text-[var(--amber)]">Approximate alignment for large changes</span>}
        </div>
      </div>

      {/* Dual Editors */}
      <div className="grid gap-4 border-b border-[var(--border-subtle)] p-4 sm:grid-cols-2 sm:p-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="font-semibold text-[var(--text-secondary)]">
              Original
            </span>
            <button
              type="button"
              onClick={() => setLeftText("")}
              className="inline-flex items-center gap-1 hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3" />
              Clear
            </button>
          </div>
          <textarea
            aria-label="Original text"
            rows={8}
            value={leftText}
            onChange={(e) => setLeftText(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="font-semibold text-[var(--text-secondary)]">
              Modified
            </span>
            <button
              type="button"
              onClick={() => setRightText("")}
              className="inline-flex items-center gap-1 hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3" />
              Clear
            </button>
          </div>
          <textarea
            aria-label="Modified text"
            rows={8}
            value={rightText}
            onChange={(e) => setRightText(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </div>

      {/* Diff Output */}
      <div className="p-4 sm:p-6">
        {viewMode === "patch" ? (
          <pre className="max-h-[360px] overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)]">
            {result?.unifiedPatch ?? ""}
          </pre>
        ) : viewMode === "split" ? (
          <div className="max-h-[380px] overflow-auto rounded-2xl border border-[var(--border-subtle)] font-[family-name:var(--font-mono)] text-xs">
            {(result?.lines ?? []).map((line, idx) => (
              <div
                key={idx}
                className="grid grid-cols-2 divide-x divide-[var(--border-subtle)] border-b border-[var(--border-subtle)] last:border-b-0"
              >
                <div
                  className={`flex gap-3 px-3 py-1 ${
                    line.kind === "remove"
                      ? "bg-[var(--rose)]/12 text-[var(--rose)]"
                      : line.kind === "add"
                        ? "bg-[var(--bg-elevated)]/30 text-[var(--text-muted)]"
                        : "text-[var(--text-secondary)]"
                  }`}
                >
                  <span className="w-7 shrink-0 text-right text-[10px] opacity-60">
                    {line.leftNumber ?? ""}
                  </span>
                  <span className="whitespace-pre-wrap break-all">
                    {line.kind === "add" ? "" : line.text}
                  </span>
                </div>
                <div
                  className={`flex gap-3 px-3 py-1 ${
                    line.kind === "add"
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : line.kind === "remove"
                        ? "bg-[var(--bg-elevated)]/30 text-[var(--text-muted)]"
                        : "text-[var(--text-secondary)]"
                  }`}
                >
                  <span className="w-7 shrink-0 text-right text-[10px] opacity-60">
                    {line.rightNumber ?? ""}
                  </span>
                  <span className="whitespace-pre-wrap break-all">
                    {line.kind === "remove" ? "" : line.text}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="max-h-[380px] overflow-auto rounded-2xl border border-[var(--border-subtle)] font-[family-name:var(--font-mono)] text-xs">
            {(result?.lines ?? []).map((line, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-3 border-b border-[var(--border-subtle)] px-3 py-1 last:border-b-0 ${
                  line.kind === "add"
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : line.kind === "remove"
                      ? "bg-[var(--rose)]/12 text-[var(--rose)]"
                      : "text-[var(--text-secondary)]"
                }`}
              >
                <span className="w-6 shrink-0 text-right text-[10px] opacity-60">
                  {line.leftNumber ?? ""}
                </span>
                <span className="w-6 shrink-0 text-right text-[10px] opacity-60">
                  {line.rightNumber ?? ""}
                </span>
                <span className="w-3 shrink-0 font-bold">
                  {line.kind === "add" ? "+" : line.kind === "remove" ? "-" : " "}
                </span>
                <span className="whitespace-pre-wrap break-all">{line.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span
          className={`font-medium ${
            error ? "text-[var(--rose)]" : "text-[var(--accent)]"
          }`}
        >
          {error
            ? `Worker error: ${error}`
            : status === "running"
              ? "Computing LCS diff in Web Worker…"
              : `Web Worker diff · ${durationMs ?? 0} ms${
                  result?.normalizedJsonApplied ? " · JSON normalized" : ""
                }`}
        </span>
        <span className="text-[var(--text-muted)]">
          Off-thread Web Worker · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
