"use client";

import { zipSync } from "fflate";
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  FileUp,
  FolderOpen,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  applyBatchRenameRules,
  generateSampleRenameFiles,
  type BatchRenameRules,
} from "@/lib/fileTools";
import type { ToolComponentProps } from "@/tools/types";

const DEFAULT_RULES: BatchRenameRules = {
  findText: " ",
  replaceText: "-",
  useRegex: false,
  prefix: "",
  suffix: "",
  caseMode: "lower",
  addNumbering: false,
  startIndex: 1,
  padDigits: 2,
};

export default function BatchRename({
  tool,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [rules, setRules] = useState<BatchRenameRules>(DEFAULT_RULES);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const folderRef = useRef<HTMLInputElement | null>(null);

  const appendFiles = (list: File[]) => {
    if (list.length === 0) return;
    setFiles((prev) => [...prev, ...list]);
    onRecordFile(list[0], tool.slug);
    notify(`Staged ${list.length} file(s) for rename preview`, "success");
  };

  const previews = useMemo(
    () => applyBatchRenameRules(files, rules),
    [files, rules]
  );

  const hasCollisions = useMemo(
    () => previews.some((p) => p.collision),
    [previews]
  );

  const changedCount = useMemo(
    () => previews.filter((p) => p.originalName !== p.nextName).length,
    [previews]
  );

  const handleDownloadZip = async () => {
    if (previews.length === 0) return;
    const entries: Record<string, Uint8Array> = {};
    const usedNames = new Map<string, number>();

    for (const item of previews) {
      let target = item.nextName;
      const seen = usedNames.get(target) ?? 0;
      usedNames.set(target, seen + 1);
      if (seen > 0) {
        const dot = target.lastIndexOf(".");
        target =
          dot > 0
            ? `${target.slice(0, dot)}-${seen + 1}${target.slice(dot)}`
            : `${target}-${seen + 1}`;
      }
      entries[target] = new Uint8Array(await item.file.arrayBuffer());
    }

    const zipped = zipSync(entries, { level: 6 });
    downloadBlob(
      new Blob([zipped.slice()], { type: "application/zip" }),
      "weiber-renamed-files.zip"
    );
    notify(`Exported ZIP with ${previews.length} renamed files`, "success");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        multiple
        className="sr-only"
        onChange={(e) => {
          appendFiles(e.target.files ? Array.from(e.target.files) : []);
          e.target.value = "";
        }}
      />
      <input
        ref={folderRef}
        type="file"
        multiple
        {...({ webkitdirectory: "" } as Record<string, string>)}
        className="sr-only"
        onChange={(e) => {
          appendFiles(e.target.files ? Array.from(e.target.files) : []);
          e.target.value = "";
        }}
      />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Add Files</span>
          </button>
          <button
            type="button"
            onClick={() => folderRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <FolderOpen className="size-3.5" />
            <span>Select Folder</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const samples = generateSampleRenameFiles();
              setFiles(samples);
              notify("Loaded 4 sample filenames", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Files (4)</span>
          </button>
          {files.length > 0 && (
            <button
              type="button"
              onClick={() => setFiles([])}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={previews.length === 0}
          onClick={() => void handleDownloadZip()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
        >
          <Archive className="size-3.5" />
          <span>Download Renamed ZIP ({previews.length})</span>
        </button>
      </div>

      {/* Main Split */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_310px]">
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
            appendFiles(Array.from(e.dataTransfer.files));
          }}
          className={`min-h-[380px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {previews.length === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Drop many files or pick a folder to batch rename
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Preview find/replace, regex rules, case transforms, prefixes, and numbered sequences locally, then download all renamed files in one ZIP.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FileUp className="size-3.5" />
                  Choose Files
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFiles(generateSampleRenameFiles());
                    notify("Loaded 4 sample filenames", "info");
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Try Sample Set
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {hasCollisions && (
                <div className="flex items-center gap-2 rounded-xl border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-xs text-[var(--amber)]">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>
                    Duplicate output names detected—ZIP export will auto-number collisions, or enable numbering.
                  </span>
                </div>
              )}

              <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                    <tr>
                      <th className="px-3 py-2.5">Original Name</th>
                      <th className="w-6 px-1 py-2.5" aria-hidden="true" />
                      <th className="px-3 py-2.5">New Filename</th>
                      <th className="px-3 py-2.5 text-right">Size</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {previews.map((item) => (
                      <tr key={item.id} className="hover:bg-[var(--bg-elevated)]/40">
                        <td className="max-w-[180px] truncate px-3 py-2 font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                          {item.originalName}
                        </td>
                        <td className="px-1 py-2 text-[var(--text-muted)]">
                          <ArrowRight className="size-3" />
                        </td>
                        <td
                          className={`max-w-[220px] truncate px-3 py-2 font-[family-name:var(--font-mono)] font-semibold ${
                            item.collision
                              ? "text-[var(--amber)]"
                              : item.originalName !== item.nextName
                                ? "text-[var(--accent)]"
                                : "text-[var(--text-primary)]"
                          }`}
                        >
                          {item.nextName}
                        </td>
                        <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                          {formatBytes(item.file.size)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Rename Pattern Controls Rail */}
        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="space-y-1.5">
            <label htmlFor="br-find" className="block font-semibold text-[var(--text-primary)]">
              Find Text {rules.useRegex ? "(Regex)" : ""}
            </label>
            <input
              id="br-find"
              type="text"
              value={rules.findText}
              onChange={(e) => setRules((r) => ({ ...r, findText: e.target.value }))}
              placeholder="Space or pattern…"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="br-replace" className="block font-semibold text-[var(--text-primary)]">
              Replace With
            </label>
            <input
              id="br-replace"
              type="text"
              value={rules.replaceText}
              onChange={(e) => setRules((r) => ({ ...r, replaceText: e.target.value }))}
              placeholder="Replacement…"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
            <span className="font-medium text-[var(--text-primary)]">Use Regular Expression</span>
            <input
              type="checkbox"
              checked={rules.useRegex}
              onChange={(e) => setRules((r) => ({ ...r, useRegex: e.target.checked }))}
              className="size-4 accent-[var(--accent)]"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="br-prefix" className="block font-semibold text-[var(--text-primary)]">
                Prefix
              </label>
              <input
                id="br-prefix"
                type="text"
                value={rules.prefix}
                onChange={(e) => setRules((r) => ({ ...r, prefix: e.target.value }))}
                placeholder="e.g. 2026-"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="br-suffix" className="block font-semibold text-[var(--text-primary)]">
                Suffix
              </label>
              <input
                id="br-suffix"
                type="text"
                value={rules.suffix}
                onChange={(e) => setRules((r) => ({ ...r, suffix: e.target.value }))}
                placeholder="e.g. -v2"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="br-case" className="block font-semibold text-[var(--text-primary)]">
              Stem Case Format
            </label>
            <select
              id="br-case"
              value={rules.caseMode}
              onChange={(e) =>
                setRules((r) => ({
                  ...r,
                  caseMode: e.target.value as BatchRenameRules["caseMode"],
                }))
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
            >
              <option value="keep">Keep original case</option>
              <option value="lower">lowercase</option>
              <option value="upper">UPPERCASE</option>
              <option value="kebab">kebab-case</option>
              <option value="snake">snake_case</option>
            </select>
          </div>

          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="font-medium text-[var(--text-primary)]">Sequential Prefix</span>
              <input
                type="checkbox"
                checked={rules.addNumbering}
                onChange={(e) => setRules((r) => ({ ...r, addNumbering: e.target.checked }))}
                className="size-4 accent-[var(--accent)]"
              />
            </label>
            {rules.addNumbering && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-[10px] text-[var(--text-muted)]">Start #</span>
                  <input
                    type="number"
                    min={0}
                    value={rules.startIndex}
                    onChange={(e) =>
                      setRules((r) => ({ ...r, startIndex: Number(e.target.value) || 0 }))
                    }
                    className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-[family-name:var(--font-mono)]"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-muted)]">Padding</span>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={rules.padDigits}
                    onChange={(e) =>
                      setRules((r) => ({ ...r, padDigits: Number(e.target.value) || 2 }))
                    }
                    className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-[family-name:var(--font-mono)]"
                  />
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {previews.length} files staged · {changedCount} renamed
        </span>
        <span className="text-[var(--text-muted)]">
          Renamed &amp; zipped locally via fflate · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
