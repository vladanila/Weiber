"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { PDFDocument } from "pdf-lib";
import {
  Download,
  FileText,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  generateSamplePhotoSet,
  renderContactSheetImage,
  type ContactSheetConfig,
  type ImageEncodeResult,
} from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

const DEFAULT_CONFIG: ContactSheetConfig = {
  columns: 3,
  gap: 20,
  cellAspect: "4:3",
  backdrop: "#ffffff",
  showCaptions: true,
  headerTitle: "Weiber Contact Sheet",
};

export default function ContactSheet({
  tool,
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [files, setFiles] = useState<File[]>(() => stagedInput?.file ? [stagedInput.file] : []);
  const [config, setConfig] = useState<ContactSheetConfig>(DEFAULT_CONFIG);
  const [rendered, setRendered] = useState<ImageEncodeResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (files.length === 0) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void renderContactSheetImage(files, config)
        .then((res) => {
          if (active) setRendered(res);
        })
        .catch(() => {});
    }, 30);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [files, config]);

  const appendImages = (list: File[]) => {
    const imgs = list.filter((f) => f.type.startsWith("image/"));
    if (imgs.length === 0) {
      notify("Select raster images (PNG, JPEG, WebP)", "warn");
      return;
    }
    setFiles((prev) => [...prev, ...imgs]);
    onRecordFile(imgs[0], tool.slug);
    notify(`Added ${imgs.length} image(s) to grid`, "success");
  };

  const handleExportPdf = async () => {
    if (!rendered) return;
    const pngBytes = new Uint8Array(await rendered.blob.arrayBuffer());
    const doc = await PDFDocument.create();
    const img = await doc.embedPng(pngBytes);
    const page = doc.addPage([rendered.width * 0.5, rendered.height * 0.5]);
    page.drawImage(img, {
      x: 0,
      y: 0,
      width: rendered.width * 0.5,
      height: rendered.height * 0.5,
    });
    const pdfBytes = await doc.save();
    downloadBlob(
      new Blob([pdfBytes.slice()], { type: "application/pdf" }),
      "weiber-contact-sheet.pdf"
    );
    notify("Exported contact sheet PDF", "success");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => {
          if (e.target.files) appendImages(Array.from(e.target.files));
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
              void generateSamplePhotoSet(6).then((samples) => {
                setFiles(samples);
                notify("Loaded 6 sample images", "info");
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Photos (6)</span>
          </button>
          {files.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFiles([]);
                setRendered(null);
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
            disabled={!rendered}
            onClick={() => void handleExportPdf()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-45"
          >
            <FileText className="size-3.5" />
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            disabled={!rendered}
            onClick={() => {
              if (!rendered) return;
              downloadBlob(rendered.blob, "weiber-contact-sheet.png");
              notify("Downloaded PNG contact sheet", "success");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
          >
            <Download className="size-3.5" />
            <span>Download PNG</span>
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
            appendImages(Array.from(e.dataTransfer.files));
          }}
          className={`min-h-[380px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {files.length === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Lay out multiple images in a captioned contact sheet grid
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Arrange photos with configurable columns, spacing, filename labels, and header titles, then export PNG or PDF locally.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FileUp className="size-3.5" />
                  Choose Images
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void generateSamplePhotoSet(6).then((samples) => {
                      setFiles(samples);
                      notify("Loaded 6 sample images", "info");
                    });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Try 6 Sample Photos
                </button>
              </div>
            </div>
          ) : rendered ? (
            <div className="flex justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
              <BitmapPreviewCanvas
                source={rendered.blob}
                label="Contact sheet preview"
                className="h-auto max-h-[540px] w-auto max-w-full rounded-lg object-contain shadow-sm"
              />
            </div>
          ) : (
            <div className="py-24 text-center text-xs text-[var(--text-muted)]">
              Composing contact sheet grid…
            </div>
          )}
        </div>

        {/* Layout Controls Rail */}
        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="space-y-1.5">
            <label htmlFor="cs-title" className="block font-semibold text-[var(--text-primary)]">
              Sheet Title
            </label>
            <input
              id="cs-title"
              type="text"
              value={config.headerTitle}
              onChange={(e) =>
                setConfig((c) => ({ ...c, headerTitle: e.target.value }))
              }
              placeholder="Optional title…"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Columns</span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                {config.columns}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[2, 3, 4, 5].map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, columns: cols }))}
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] font-bold ${
                    config.columns === cols
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {cols}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Tile Aspect</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(["1:1", "4:3", "16:9"] as const).map((ar) => (
                <button
                  key={ar}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, cellAspect: ar }))}
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] font-medium ${
                    config.cellAspect === ar
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {ar}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Paper Backdrop</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "#ffffff", label: "White" },
                  { id: "#faf9f5", label: "Cream" },
                  { id: "#111827", label: "Dark" },
                ] as const
              ).map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, backdrop: bg.id }))}
                  className={`rounded-xl border py-1.5 font-medium ${
                    config.backdrop === bg.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
            <span className="font-medium text-[var(--text-primary)]">Show Filenames</span>
            <input
              type="checkbox"
              checked={config.showCaptions}
              onChange={(e) =>
                setConfig((c) => ({ ...c, showCaptions: e.target.checked }))
              }
              className="size-4 accent-[var(--accent)]"
            />
          </label>
        </aside>
      </WorkspaceSplit>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {rendered
            ? `${files.length} images · ${rendered.width}×${rendered.height} px (${formatBytes(rendered.blob.size)})`
            : "Ready to compose contact sheet"}
        </span>
        <span className="text-[var(--text-muted)]">
          Rendered locally on Canvas · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
