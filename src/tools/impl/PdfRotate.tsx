"use client";

import { LivePreview } from "@/components/PagePreview";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, FileUp, RotateCw, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ToolChainBar } from "@/components/ToolChainBar";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import { resolvePageSelection } from "@/lib/pdfRasterTools";
import { generateSamplePdfFile, rotatePdfPages, getPdfPageCount } from "@/lib/pdfTools";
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
  const [inspection, setInspection] = useState<{ file: File; count: number } | null>(null);
  useEffect(() => {
    if (!sourceFile) return;
    let active = true;
    void getPdfPageCount(sourceFile).then((count) => {
      if (active) setInspection({ file: sourceFile, count });
    }).catch(() => {
      if (active) setInspection({ file: sourceFile, count: 0 });
    });
    return () => { active = false; };
  }, [sourceFile]);
  const total = inspection?.file === sourceFile ? inspection.count : null;
  const selection = total ? resolvePageSelection(scope === "all" ? null : rangeText, total) : null;
  const invalid = !selection || !!selection.error;
  const fileRef = useRef<HTMLInputElement | null>(null);

  const buildOutput = useCallback((file: File) =>
    rotatePdfPages(file, angle, scope === "all" ? "all" : resolvePageSelection(rangeText, total ?? 0).pages),
    [angle, scope, rangeText, total]);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setOutputFile(null);
    setSourceFile(file);
    onRecordFile(file, "pdf-rotate");
  };

  const handleSample = async () => {
    const sample = await generateSamplePdfFile();
    handleLoad(sample);
    notify("Loaded 3-page sample PDF", "info");
  };

  const handleRotate = async (download = true) => {
    if (!sourceFile || invalid) return;
    setBusy(true);
    try {
      const bytes = await buildOutput(sourceFile);
      const outName = `${sourceFile.name.replace(/\.pdf$/i, "")}-rotated-${angle}.pdf`;
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      setOutputFile(new File([blob], outName, { type: "application/pdf" }));
      if (download) downloadBlob(blob, outName);
      notify(download ? `Rotated PDF by ${angle}°` : "PDF ready. Choose the next tool.", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Rotate failed", "warn");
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
                setInspection(null);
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
          disabled={!sourceFile || busy || invalid}
          onClick={() => void handleRotate()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>{busy ? "Rotating…" : "Rotate & Download"}</span>
        </button>
      </div>

      <WorkspaceSplit initial={300} className="gap-6 p-5 sm:p-6">
        <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center">
          {!sourceFile && <RotateCw className="size-8 text-[var(--accent)]" />}
          {sourceFile ? (
            <>
              {!invalid && <LivePreview file={sourceFile} build={buildOutput} />}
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
                  onClick={() => { setOutputFile(null); setAngle(deg); }}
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
                onClick={() => { setOutputFile(null); setScope("all"); }}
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
                onClick={() => { setOutputFile(null); setScope("range"); }}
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
                aria-label="Page range"
                aria-invalid={!!selection?.error}
                value={rangeText}
                onChange={(e) => setRangeText(e.target.value)}
                placeholder="e.g. 1, 3-5"
                className="mt-2 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs"
              />
            )}
            {sourceFile && (
              <p role="status" className={invalid ? "text-[var(--rose)]" : "text-[var(--text-secondary)]"}>
                {total === null ? "Reading page count…" : !total ? "Unable to read this PDF." :
                  selection?.error ?? `${selection?.pages.length} of ${total} pages selected`}
              </p>
            )}
          </div>
        </aside>
      </WorkspaceSplit>
      {sourceFile && !invalid && (
        <div className="border-t border-[var(--border-subtle)] px-5 py-3.5">
          <ToolChainBar
            file={outputFile}
            onPrepare={() => void handleRotate(false)}
            currentSlug="pdf-rotate"
          />
        </div>
      )}
    </fieldset>
  );
}
