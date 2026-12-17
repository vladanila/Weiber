"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
  AlertCircle,
  Download,
  Eraser,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  readPdfMetadata,
  updatePdfMetadata,
  type PdfMetadataFields,
} from "@/lib/pdfTools";
import { usePdfSource } from "@/lib/usePdfSource";
import type { ToolComponentProps } from "@/tools/types";

export default function PdfMetadata({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [meta, setMeta] = useState<PdfMetadataFields | null>(null);
  const [form, setForm] = useState({
    title: "",
    author: "",
    subject: "",
    keywords: "",
    creator: "",
    producer: "",
  });
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoaded = useCallback(
    async (nextBytes: Uint8Array, nextFile: File) => {
      const read = await readPdfMetadata(nextBytes);
      setMeta(read);
      setForm({
        title: read.title,
        author: read.author,
        subject: read.subject,
        keywords: read.keywords,
        creator: read.creator,
        producer: read.producer,
      });
      notify(`Loaded metadata from ${nextFile.name}`, "success");
    },
    [notify]
  );

  const pdf = usePdfSource({
    toolSlug: tool.slug,
    stagedInput,
    onClearStagedInput,
    onRecordFile,
    notify,
    onLoaded: handleLoaded,
    onReset: () => {
      setMeta(null);
      setForm({
        title: "",
        author: "",
        subject: "",
        keywords: "",
        creator: "",
        producer: "",
      });
    },
  });

  const handleExport = async (stripAll: boolean) => {
    if (!pdf.bytes || !pdf.file) return;
    pdf.setBusy(true);
    try {
      const updatedBytes = await updatePdfMetadata(pdf.bytes, form, stripAll);
      if (stripAll) {
        setForm({
          title: "",
          author: "",
          subject: "",
          keywords: "",
          creator: "",
          producer: "",
        });
      }
      const nextRead = await readPdfMetadata(updatedBytes);
      setMeta(nextRead);
      pdf.setBytes(updatedBytes);
      const stem = pdf.file.name.replace(/\.pdf$/i, "") || "document";
      const outName = stripAll ? `${stem}-cleaned.pdf` : `${stem}-meta.pdf`;
      downloadBlob(
        new Blob([updatedBytes.slice()], { type: "application/pdf" }),
        outName
      );
      notify(
        stripAll ? `Stripped metadata & saved ${outName}` : `Saved ${outName}`,
        "success"
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update PDF metadata",
        "warn"
      );
    } finally {
      pdf.setBusy(false);
    }
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,application/pdf"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void pdf.loadFile(f);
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
            <span>Select PDF</span>
          </button>

          <button
            type="button"
            disabled={pdf.busy}
            onClick={() => void pdf.loadSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample PDF</span>
          </button>

          {meta && (
            <button
              type="button"
              onClick={pdf.clear}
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
            disabled={!meta || pdf.busy}
            onClick={() => void handleExport(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--rose)] hover:bg-[var(--rose)]/15 disabled:opacity-45"
          >
            <Eraser className="size-3.5" />
            <span>Remove Info &amp; XMP</span>
          </button>

          <button
            type="button"
            disabled={!meta || pdf.busy}
            onClick={() => void handleExport(false)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
          >
            <Download className="size-3.5" />
            <span>Save Metadata PDF</span>
          </button>
        </div>
      </div>

      {/* Main Split */}
      <WorkspaceSplit initial={300}>
        <div
          {...pdf.dragHandlers}
          className={`min-h-[360px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            pdf.isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {pdf.error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
              <AlertCircle className="size-4 shrink-0" />
              <span>{pdf.error}</span>
            </div>
          )}

          {!meta ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Drop a PDF to view, edit, or strip metadata
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Inspect or update Title, Author, Subject, Keywords, and Producer tags losslessly without rasterizing pages.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FileUp className="size-3.5" />
                  Select PDF
                </button>
                <button
                  type="button"
                  onClick={() => void pdf.loadSample()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Load Sample PDF
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  { key: "title", label: "Document Title", placeholder: "e.g. Quarterly Report" },
                  { key: "author", label: "Author", placeholder: "e.g. Jane Doe" },
                  { key: "subject", label: "Subject", placeholder: "Topic or summary" },
                  {
                    key: "keywords",
                    label: "Keywords (comma-separated)",
                    placeholder: "finance, 2026, draft",
                  },
                  { key: "creator", label: "Creator App", placeholder: "e.g. Weiber Studio" },
                  { key: "producer", label: "PDF Producer", placeholder: "e.g. pdf-lib" },
                ] as const
              ).map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <label
                    htmlFor={`meta-${field.key}`}
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    {field.label}
                  </label>
                  <input
                    id={`meta-${field.key}`}
                    type="text"
                    value={form[field.key]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    placeholder={field.placeholder}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Info Rail */}
        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5">
          <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Document Info
          </h2>
          <div className="space-y-2.5 text-xs">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Pages &amp; Size</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                {meta && pdf.file
                  ? `${meta.pageCount} pages · ${formatBytes(pdf.file.size)}`
                  : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Created</p>
              <p className="mt-0.5 truncate font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-primary)]">
                {meta?.creationDate ?? "—"}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Modified</p>
              <p className="mt-0.5 truncate font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-primary)]">
                {meta?.modificationDate ?? "—"}
              </p>
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
            Editing changes the document information fields. Removal clears the information dictionary and XMP metadata streams. Page content, annotations and attachments can still identify people.
          </p>
        </aside>
      </WorkspaceSplit>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {pdf.file ? `Inspecting ${pdf.file.name}` : "Ready to inspect PDF metadata"}
        </span>
        <span className="text-[var(--text-muted)]">
          Lossless pdf-lib header edit · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
