"use client";

import { LivePreview } from "@/components/PagePreview";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, FileUp, Sparkles, Stamp, Trash2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { ToolChainBar } from "@/components/ToolChainBar";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import { generateSamplePdfFile, watermarkPdfFile } from "@/lib/pdfTools";
import type { ToolComponentProps } from "@/tools/types";

export default function PdfWatermark({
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
  const [text, setText] = useState("CONFIDENTIAL");
  const [opacity, setOpacity] = useState(0.25);
  const [fontSize, setFontSize] = useState(48);
  const [rotationDeg, setRotationDeg] = useState(45);
  const [colorHex, setColorHex] = useState("#dc2626");
  const [busy, setBusy] = useState(false);
  const [outputFile, setOutputFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const buildOutput = useCallback((file: File) =>
    watermarkPdfFile(file, { text, opacity, fontSize, rotationDeg, colorHex }),
    [text, opacity, fontSize, rotationDeg, colorHex]);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setOutputFile(null);
    setSourceFile(file);
    onRecordFile(file, "pdf-watermark");
  };

  const handleSample = async () => {
    const sample = await generateSamplePdfFile();
    handleLoad(sample);
    notify("Loaded 3-page sample PDF", "info");
  };

  const handleExport = async (download = true) => {
    if (!sourceFile) return;
    setBusy(true);
    try {
      const bytes = await buildOutput(sourceFile);
      const outName = `${sourceFile.name.replace(/\.pdf$/i, "")}-watermarked.pdf`;
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      setOutputFile(new File([blob], outName, { type: "application/pdf" }));
      if (download) downloadBlob(blob, outName);
      notify(download ? "Exported watermarked PDF" : "PDF ready. Choose the next tool.", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Watermark failed", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <fieldset disabled={busy} onChangeCapture={() => setOutputFile(null)}
      className="studio-card min-w-0 overflow-hidden rounded-3xl">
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

      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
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
                setOutputFile(null);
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
          onClick={() => void handleExport()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>{busy ? "Stamping…" : "Download PDF"}</span>
        </button>
      </div>

      <WorkspaceSplit initial={300} className="gap-6 p-5 sm:p-6">
        <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center">
          {!sourceFile && <Stamp className="size-8 text-[var(--accent)]" />}
          {sourceFile ? (
            <>
              <LivePreview file={sourceFile} build={buildOutput} />
              <p className="mt-3 font-[family-name:var(--font-mono)] text-sm font-semibold text-[var(--text-primary)]">
                {sourceFile.name}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {formatBytes(sourceFile.size)} · Ready to stamp &ldquo;{text || "CONFIDENTIAL"}&rdquo;
              </p>
            </>
          ) : (
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Open a PDF or load the 3-page sample to stamp a diagonal or centered watermark across all pages.
            </p>
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">
              Watermark Text
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Opacity</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                {Math.round(opacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.9}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Font Size</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                {fontSize}px
              </span>
            </div>
            <input
              type="range"
              min={16}
              max={96}
              step={2}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold text-[var(--text-primary)]">
                Rotation (°)
              </label>
              <input
                type="number"
                value={rotationDeg}
                onChange={(e) => setRotationDeg(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-[var(--text-primary)]">
                Color
              </label>
              <input
                type="color"
                value={colorHex}
                onChange={(e) => setColorHex(e.target.value)}
                className="h-8 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
              />
            </div>
          </div>
        </aside>
      </WorkspaceSplit>
      {sourceFile && (
        <div className="border-t border-[var(--border-subtle)] px-5 py-3.5">
          <ToolChainBar
            file={outputFile}
            onPrepare={() => void handleExport(false)}
            currentSlug="pdf-watermark"
          />
        </div>
      )}
    </fieldset>
  );
}
