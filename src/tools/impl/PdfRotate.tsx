"use client";

import { Download, FileUp, RotateCw, Sparkles, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { ToolChainBar } from "@/components/ToolChainBar";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import { parsePageRange } from "@/lib/pdfRasterTools";
import { generateSamplePdfFile, rotatePdfPages } from "@/lib/pdfTools";
import type { ToolComponentProps } from "@/tools/types";

export default function PdfRotate({
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" &&
    stagedInput.file &&
    (stagedInput.file.type === "application/pdf" ||
      stagedInput.file.name.toLowerCase().endsWith(".pdf"))
      ? stagedInput.file
      : null
  );
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [scope, setScope] = useState<"all" | "range">("all");
  const [rangeText, setRangeText] = useState("1");
  const [busy, setBusy] = useState(false);
  const [outputFile, setOutputFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    onRecordFile(file, "pdf-rotate");
  };

  const handleSample = async () => {
    const sample = await generateSamplePdfFile();
    handleLoad(sample);
    notify("Loaded 3-page sample PDF", "info");
  };

  const handleRotate = async () => {
    if (!sourceFile) return;
    setBusy(true);
    try {
      const pages =
        scope === "all" ? "all" : parsePageRange(rangeText, 999);
      const bytes = await rotatePdfPages(sourceFile, angle, pages);
      const outName = `${sourceFile.name.replace(/\.pdf$/i, "")}-rotated-${angle}.pdf`;
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      setOutputFile(new File([blob], outName, { type: "application/pdf" }));
      downloadBlob(blob, outName);
      notify(`Rotated PDF by ${angle}°`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Rotate failed", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        onChange={(e) => {
          handleLoad(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>{sourceFile ? "Replace PDF" : "Open PDF"}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample PDF</span>
          </button>
          {sourceFile && (
            <button
              type="button"
              onClick={() => {
                setSourceFile(null);
                onClearStagedInput();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={!sourceFile || busy}
          onClick={() => void handleRotate()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>{busy ? "Rotating…" : "Rotate & Download"}</span>
        </button>
      </div>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center">
          <RotateCw className="size-8 text-[var(--accent)]" />
          {sourceFile ? (
            <>
              <p className="mt-3 font-[family-name:var(--font-mono)] text-sm font-semibold text-[var(--text-primary)]">
                {sourceFile.name}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {formatBytes(sourceFile.size)} · Rotation: {angle}° clockwise (
                {scope === "all" ? "all pages" : `pages ${rangeText}`})
              </p>
            </>
          ) : (
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Open a PDF or load the sample to turn individual pages or the whole document.
            </p>
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <span className="font-semibold text-[var(--text-primary)]">Angle</span>
            <div className="grid grid-cols-3 gap-2">
              {([90, 180, 270] as const).map((deg) => (
                <button
                  key={deg}
                  type="button"
                  onClick={() => setAngle(deg)}
                  className={`rounded-xl border py-2 font-[family-name:var(--font-mono)] font-semibold ${
                    angle === deg
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {deg}°
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="font-semibold text-[var(--text-primary)]">Pages</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`rounded-xl border py-1.5 font-semibold ${
                  scope === "all"
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                }`}
              >
                All Pages
              </button>
              <button
                type="button"
                onClick={() => setScope("range")}
                className={`rounded-xl border py-1.5 font-semibold ${
                  scope === "range"
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                }`}
              >
                Page Range
              </button>
            </div>
            {scope === "range" && (
              <input
                type="text"
                value={rangeText}
                onChange={(e) => setRangeText(e.target.value)}
                placeholder="e.g. 1, 3-5"
                className="mt-2 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs"
              />
            )}
          </div>
        </aside>
      </div>
      {(outputFile || sourceFile) && (
        <div className="border-t border-[var(--border-subtle)] px-5 py-3.5">
          <ToolChainBar
            file={outputFile ?? sourceFile}
            currentSlug="pdf-rotate"
            targetSlugs={["pdf-watermark", "pdf-page-numbers", "pdf-compress", "pdf-to-images"]}
          />
        </div>
      )}
    </div>
  );
}
