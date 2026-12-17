"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { allocateArchiveNames, packFiles } from "@/lib/zipTools";
import {
  AlertCircle,
  Archive,
  Download,
  FileImage,
  FileUp,
  Play,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  IMAGE_FORMAT_OPTIONS,
  compressImageFile,
  generateSamplePhotoSet,
  type ImageEncodeResult,
  type ImageOutputFormat,
} from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

interface ProcessedBatchItem {
  id: string;
  file: File;
  outputName: string;
  result: ImageEncodeResult | null;
  error: string | null;
}

const WIDTH_PRESETS: Array<{ label: string; value: number | null }> = [
  { label: "Original", value: null },
  { label: "1920px", value: 1920 },
  { label: "1280px", value: 1280 },
  { label: "800px", value: 800 },
];

export default function BatchImage({
  tool,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<ImageOutputFormat>("image/webp");
  const [quality, setQuality] = useState(84);
  const [maxWidth, setMaxWidth] = useState<number | null>(1280);
  const [suffix, setSuffix] = useState("-min");
  const [results, setResults] = useState<ProcessedBatchItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const job = useRef(0);
  const clearResults = () => {
    job.current++;
    setBusy(false);
    setResults([]);
  };
  const fileRef = useRef<HTMLInputElement | null>(null);

  const appendFiles = (list: File[]) => {
    const valid = list.filter((f) => f.type.startsWith("image/"));
    if (valid.length === 0) {
      notify("Please select raster image files (PNG, JPEG, WebP)", "warn");
      return;
    }
    setFiles((prev) => [...prev, ...valid]);
    clearResults();
    onRecordFile(valid[0], tool.slug);
    notify(`Staged ${valid.length} image(s)`, "success");
  };

  const handleRunBatch = async () => {
    if (files.length === 0) return;
    const id = ++job.current;
    setBusy(true);
    const ext = IMAGE_FORMAT_OPTIONS.find((f) => f.mime === format)?.ext ?? "webp";
    const nextResults: ProcessedBatchItem[] = [];

    for (let i = 0; i < files.length; i++) {
      if (id !== job.current) return;
      const f = files[i];
      const stem = f.name.replace(/\.[^.]+$/, "") || `image-${i + 1}`;
      const outName = `${stem}${suffix.trim()}.${ext}`;
      try {
        const res = await compressImageFile(f, {
          format,
          quality,
          maxWidth,
        });
        nextResults.push({
          id: `${i}-${f.name}`,
          file: f,
          outputName: `${stem}${suffix.trim()}.${IMAGE_FORMAT_OPTIONS.find((option) => option.mime === res.actualMime)?.ext ?? ext}`,
          result: res,
          error: null,
        });
      } catch (err) {
        nextResults.push({
          id: `${i}-${f.name}`,
          file: f,
          outputName: outName,
          result: null,
          error: err instanceof Error ? err.message : "Failed to encode",
        });
      }
    }

    if (id !== job.current) return;
    const ready = nextResults.filter((item) => item.result);
    const names = allocateArchiveNames(ready.map((item) => item.outputName.replace(/[\\/]/g, "_")));
    ready.forEach((item, i) => { item.outputName = names[i]; });
    setResults(nextResults);
    setBusy(false);
    const okCount = nextResults.filter((r) => r.result !== null).length;
    notify(`Processed ${okCount} image(s) locally`, "success");
  };

  const handleDownloadZip = async () => {
    const ready = results.filter((r) => r.result !== null);
    if (ready.length === 0) return;
    try {
      const archive = await packFiles(ready.map((item) => ({ name: item.outputName, blob: item.result!.blob })));
      downloadBlob(archive.blob, "weiber-batch-images.zip");
      notify(`Packed ${archive.count} files into ZIP`, "success");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not create ZIP", "warn");
    }
  };

  const totalOrigBytes = files.reduce((sum, f) => sum + f.size, 0);
  const totalOutBytes = results.reduce(
    (sum, r) => sum + (r.result?.blob.size ?? 0),
    0
  );
  const savedPct =
    totalOrigBytes > 0 && totalOutBytes > 0
      ? Math.round(((totalOrigBytes - totalOutBytes) / totalOrigBytes) * 100)
      : null;

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/avif"
        className="sr-only"
        onChange={(e) => {
          if (e.target.files) appendFiles(Array.from(e.target.files));
          e.target.value = "";
        }}
      />

      {/* Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Add Images</span>
          </button>
          <button
            type="button"
            onClick={() => {
              void generateSamplePhotoSet(4).then((samples) => {
                setFiles(samples);
                clearResults();
                notify("Generated 4 sample images", "info");
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Set (4)</span>
          </button>
          {files.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFiles([]);
                clearResults();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={files.length === 0 || busy}
            onClick={() => void handleRunBatch()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-45"
          >
            <Play className="size-3.5 text-[var(--accent)]" />
            <span>{busy ? "Processing…" : `Process All (${files.length})`}</span>
          </button>

          <button
            type="button"
            disabled={results.filter((r) => r.result !== null).length === 0}
            onClick={() => void handleDownloadZip()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
          >
            <Archive className="size-3.5" />
            <span>Download ZIP</span>
          </button>
        </div>
      </div>

      {/* Main Split */}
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
            appendFiles(Array.from(e.dataTransfer.files));
          }}
          className={`min-h-[380px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {files.length === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Drop dozens of images to resize, compress &amp; convert to ZIP
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Batch-optimize PNG, JPEG, and WebP photos simultaneously using OffscreenCanvas with EXIF stripped automatically.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FileUp className="size-3.5" />
                  Select Images
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void generateSamplePhotoSet(4).then((samples) => {
                      setFiles(samples);
                      clearResults();
                    });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Try Sample Set (4)
                </button>
              </div>
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-3">
              {results.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <FileImage className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                        {item.outputName}
                      </p>
                      {item.result ? (
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {item.result.width}×{item.result.height} ·{" "}
                          <span className="line-through">{formatBytes(item.file.size)}</span> →{" "}
                          <span className="font-semibold text-[var(--accent)]">
                            {formatBytes(item.result.blob.size)}
                          </span>
                        </p>
                      ) : (
                        <p className="mt-0.5 flex items-center gap-1 text-[var(--rose)]">
                          <AlertCircle className="size-3" />
                          {item.error}
                        </p>
                      )}
                    </div>
                  </div>

                  {item.result && (
                    <button
                      type="button"
                      onClick={() => downloadBlob(item.result!.blob, item.outputName)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                    >
                      <Download className="size-3.5" />
                      Save
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {files.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
                >
                  <span className="truncate font-[family-name:var(--font-mono)] font-medium text-[var(--text-primary)]">
                    {f.name}
                  </span>
                  <span className="shrink-0 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                    {formatBytes(f.size)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Settings Rail */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="space-y-2">
            <p className="font-[family-name:var(--font-mono)] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Output Format
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {IMAGE_FORMAT_OPTIONS.slice(0, 3).map((opt) => (
                <button
                  key={opt.mime}
                  type="button"
                  onClick={() => {
                    setFormat(opt.mime);
                    clearResults();
                  }}
                  className={`rounded-xl border py-2 font-semibold transition ${
                    format === opt.mime
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-[family-name:var(--font-mono)] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Max Width
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {WIDTH_PRESETS.map((w) => (
                <button
                  key={w.label}
                  type="button"
                  onClick={() => {
                    setMaxWidth(w.value);
                    clearResults();
                  }}
                  className={`rounded-xl border py-2 font-medium transition ${
                    maxWidth === w.value
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Quality</span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                {quality}%
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              value={quality}
              onChange={(e) => {
                setQuality(Number(e.target.value));
                clearResults();
              }}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="batch-img-suffix" className="block font-semibold text-[var(--text-primary)]">
              Filename Suffix
            </label>
            <input
              id="batch-img-suffix"
              type="text"
              value={suffix}
              onChange={(e) => { setSuffix(e.target.value); clearResults(); }}
              placeholder="-min"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[var(--text-primary)]"
            />
          </div>

          {savedPct !== null && (
            <div className="rounded-xl border border-[var(--emerald)]/40 bg-[var(--emerald)]/10 p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Batch Savings</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--emerald)]">
                {formatBytes(totalOrigBytes)} → {formatBytes(totalOutBytes)} ({savedPct}%)
              </p>
            </div>
          )}
        </aside>
      </WorkspaceSplit>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {files.length} images staged ({formatBytes(totalOrigBytes)})
        </span>
        <span className="text-[var(--text-muted)]">
          OffscreenCanvas + fflate ZIP · EXIF stripped locally
        </span>
      </div>
    </div>
  );
}
