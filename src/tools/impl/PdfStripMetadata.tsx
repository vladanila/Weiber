"use client";

import { Download, FileUp, ShieldOff, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ToolChainBar } from "@/components/ToolChainBar";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  generateSamplePdfFile,
  readPdfMetadata,
  stripPdfMetadata,
  type PdfMetadataFields,
} from "@/lib/pdfTools";
import type { ToolComponentProps } from "@/tools/types";

export default function PdfStripMetadata({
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
  const [inspection, setInspection] = useState<{ file: File; meta: PdfMetadataFields } | null>(null);
  const meta = inspection?.file === sourceFile ? inspection.meta : null;
  useEffect(() => {
    if (!sourceFile) return;
    let active = true;
    void sourceFile.arrayBuffer()
      .then((bytes) => readPdfMetadata(new Uint8Array(bytes)))
      .then((info) => {
        if (active) setInspection({ file: sourceFile, meta: info });
      })
      .catch(() => {
        if (active) notify("Unable to inspect the PDF metadata", "warn");
      });
    return () => { active = false; };
  }, [sourceFile, notify]);
  const [busy, setBusy] = useState(false);
  const [outputFile, setOutputFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = async (file: File | null) => {
    if (!file) return;
    setOutputFile(null);
    setSourceFile(file);
    onRecordFile(file, "pdf-strip-metadata");
  };

  const handleSample = async () => {
    const sample = await generateSamplePdfFile();
    await handleLoad(sample);
    notify("Loaded 3-page sample PDF", "info");
  };

  const handleStrip = async (download = true) => {
    if (!sourceFile) return;
    setBusy(true);
    try {
      const bytes = await stripPdfMetadata(sourceFile);
      const outName = `${sourceFile.name.replace(/\.pdf$/i, "")}-clean.pdf`;
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      setOutputFile(new File([blob], outName, { type: "application/pdf" }));
      if (download) downloadBlob(blob, outName);
      notify(download ? "Stripped PDF metadata & exported clean file" : "PDF ready. Choose the next tool.", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Metadata scrub failed", "warn");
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
          void handleLoad(e.target.files?.[0] ?? null);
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
          disabled={!sourceFile || busy}
          onClick={() => void handleStrip()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>{busy ? "Scrubbing…" : "Strip & Download"}</span>
        </button>
      </div>

      <div className="p-5 sm:p-6">
        {!sourceFile ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
            <ShieldOff className="size-8 text-[var(--accent)]" />
            <p className="mt-3 max-w-md text-xs text-[var(--text-muted)]">
              Open a PDF to remove document information, dates, custom fields and XMP metadata streams.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
              {sourceFile.name} · {formatBytes(sourceFile.size)}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Page content, annotations and attachments may still contain personal details.
            </p>
            {meta && (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {[
                  { label: "Title", value: meta.title || "—" },
                  { label: "Author", value: meta.author || "—" },
                  { label: "Creator", value: meta.creator || "—" },
                  { label: "Producer", value: meta.producer || "—" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-[var(--text-muted)]">{row.label}: </span>
                    <span className="font-[family-name:var(--font-mono)] text-[var(--text-primary)]">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {sourceFile && (
        <div className="border-t border-[var(--border-subtle)] px-5 py-3.5">
          <ToolChainBar
            file={outputFile}
            onPrepare={() => void handleStrip(false)}
            currentSlug="pdf-strip-metadata"
          />
        </div>
      )}
    </fieldset>
  );
}
