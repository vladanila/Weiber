"use client";

import { ProgressButton, Odometer } from "@/components/MotionControls";

import { LayoutControls, EnlargedPage, OutputPanel, useAssemblyPreview } from "@/components/AssemblyPreview";
import { usePageDrag } from "@/components/usePageDrag";
import { defaultLayout, pageCount, type ImageLayout } from "@/lib/imageLayout";
import { GripVertical, Maximize2 } from "lucide-react";
import { PagePreview } from "@/components/PagePreview";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
  AlertCircle,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  CopyPlus,
  Download,
  FileUp,
  RotateCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ToolChainBar } from "@/components/ToolChainBar";
import { HistoryButtons, useEditHistory } from "@/components/EditControls";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  assemblePdfDocument,
  generateSamplePdfFile,
  inspectFilesForWorkbench,
  type PageTile,
  type SourceDocument,
} from "@/lib/pdfTools";
import type { ToolComponentProps } from "@/tools/types";

export default function PdfWorkbench({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const merge = tool.slug === "merge-pdf";
  const imageTool = tool.slug === "images-to-pdf";
  const [docs, setDocs] = useState<SourceDocument[]>([]);
  const [tiles, setTiles, history, resetTiles] = useEditHistory<PageTile[]>([]);
  const imagesOnly = tiles.length > 0 && tiles.every(tile => tile.kind === "image");
  const imageOrder = imageTool && imagesOnly;
  const organize = tool.slug === "pdf-organize";
  const strip = merge || imageOrder || organize;
  const cardType = merge ? "PDF" : imageOrder ? "Image" : "Page";
  const itemName = merge ? "PDF" : imageOrder ? "image" : "page";
  const [prepared, setPrepared] = useState<{ file: File; tiles: PageTile[]; watermarkText: string; layout?: ImageLayout } | null>(null);
  const [watermarkText, setWatermarkText] = useState("");
  const [exporting, setExporting] = useState<"all" | "selected" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const handoffLoadedRef = useRef<string | null>(null);

  const preset = useMemo(() => {
    switch (tool.slug) {
      case "merge-pdf":
        return {
          accept: ".pdf,application/pdf",
          emptyTitle: "Drop two or more PDFs to merge in any order",
          emptyBody: "Drag the files left or right to set the merge order. Pages stay in their original order within each PDF.",
          addLabel: "Add PDFs",
          exportLabel: "Merge & Export",
        };
      case "images-to-pdf":
        return {
          accept: ".png,.jpg,.jpeg,image/png,image/jpeg",
          emptyTitle: "Drop PNG or JPEG images to build a PDF",
          emptyBody: "Drag images left or right to set their order, then choose how many to fit on each PDF page.",
          addLabel: "Add Images",
          exportLabel: "Create PDF",
        };
      case "pdf-reverse":
        return {
          accept: ".pdf,application/pdf",
          emptyTitle: "Drop a PDF to reverse page order",
          emptyBody: "Flip pages from back-to-front cleanly in one click and download the reversed PDF locally.",
          addLabel: "Select PDF",
          exportLabel: "Export Reversed",
        };
      case "pdf-extract-delete":
        return {
          accept: ".pdf,application/pdf",
          emptyTitle: "Drop a PDF to extract or delete pages",
          emptyBody: "Check the pages you want to keep or remove, then export either your selection or the remaining pages.",
          addLabel: "Select PDF",
          exportLabel: "Export All",
        };
      case "pdf-organize":
        return {
          accept: ".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg",
          emptyTitle: "Drop a PDF to rotate, reorder, or duplicate pages",
          emptyBody: "Drag thumbnails left or right to arrange your pages. Rotate, duplicate or remove pages before exporting.",
          addLabel: "Select PDF",
          exportLabel: "Export PDF",
        };
      default:
        return {
          accept: ".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg",
          emptyTitle: "Drop PDFs or PNG/JPEG images to assemble",
          emptyBody: "Merge multiple documents, reorder pages, rotate, duplicate, extract subsets, reverse order, or stamp a watermark locally via pdf-lib.",
          addLabel: "Add PDF / Images",
          exportLabel: "Export PDF",
        };
    }
  }, [tool.slug]);

  const appendFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setBusy(true);
      setError(null);
      try {
        // PDF embedding accepts JPEG/PNG. Decode other browser image formats once.
        const inputs: File[] = [];
        for (const file of files) {
          if (merge || !file.type.startsWith("image/") || ["image/png", "image/jpeg"].includes(file.type)) {
            inputs.push(file);
            continue;
          }
          const { decodeImageAsset, renderDrawnCanvasToBlob } = await import("@/lib/imageTools");
          const image = await decodeImageAsset(file);
          try {
            const png = await renderDrawnCanvasToBlob(image.width, image.height, "image/png", 1,
              (ctx) => image.draw(ctx, 0, 0, image.width, image.height));
            inputs.push(new File([png], file.name + ".png", { type: "image/png" }));
          } finally {
            image.release();
          }
        }
        const res = await inspectFilesForWorkbench(inputs, merge ? "files" : "pages");
        setDocs((prev) => [...prev, ...res.docs]);
        setTiles((prev) => [...prev, ...res.pages]);
        for (const f of files) {
          onRecordFile(f, tool.slug);
        }
        const added = merge ? "PDF" : imageTool && res.pages.every(t => t.kind === "image") ? "image" : "page";
        notify(
          `Added ${res.pages.length} ${added}${res.pages.length === 1 ? "" : "s"} locally`,
          "success"
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to parse PDF/image";
        setError(msg);
        notify(msg, "warn");
      } finally {
        setBusy(false);
      }
    },
    [notify, onRecordFile, tool.slug, setTiles, merge, imageTool]
  );

  useEffect(() => {
    if (stagedInput?.mode !== "file" || !stagedInput.file) return;
    if (handoffLoadedRef.current === stagedInput.id) return;
    const isSupported =
      stagedInput.mime === "application/pdf" ||
      stagedInput.mime.startsWith("image/") ||
      /\.(pdf|png|jpe?g)$/i.test(stagedInput.name);
    if (!isSupported) return;

    const file = stagedInput.file;
    const timer = window.setTimeout(() => {
      handoffLoadedRef.current = stagedInput.id;
      onClearStagedInput();
      void appendFiles([file]);
    }, 20);
    return () => window.clearTimeout(timer);
  }, [appendFiles, onClearStagedInput, stagedInput]);

  const docsMap = useMemo(() => {
    const map = new Map<string, SourceDocument>();
    for (const d of docs) map.set(d.id, d);
    return map;
  }, [docs]);

  const selectedCount = useMemo(
    () => tiles.filter((t) => t.selected).length,
    [tiles]
  );

  const handleGenerateSample = async () => {
    setBusy(true);
    try {
      const samplePdf = await generateSamplePdfFile();
      await appendFiles([samplePdf]);
    } finally {
      setBusy(false);
    }
  };

  const [layout, setLayout] = useState(defaultLayout);
  const [zoom, setZoom] = useState<number | null>(null);
  const [size, setSize] = useState(160);
  const [view, setView] = useState<"grid" | "all" | "selected">("grid");
  const activeLayout = imagesOnly ? layout : undefined;
  const partial = selectedCount > 0 && selectedCount < tiles.length;
  const selectedOnly = view === "selected" && partial;
  const request = useMemo(() => ({
    docs: docsMap, pages: selectedOnly ? tiles.filter(tile => tile.selected) : tiles,
    watermarkText, layout: activeLayout,
  }), [docsMap, tiles, selectedOnly, watermarkText, activeLayout]);
  const preview = useAssemblyPreview(request, view !== "grid");
  const { grid, start, marker, revealFile } = usePageDrag(tiles, setTiles, cardType, strip);

  const moveTile = (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= tiles.length) return;
    if (strip) revealFile(tiles[idx].uid);
    setTiles((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const rotateTile = (uid: string) => {
    setTiles((prev) =>
      prev.map((t) =>
        t.uid === uid
          ? { ...t, rotationDelta: (t.rotationDelta + 90) % 360 }
          : t
      )
    );
  };

  const duplicateTile = (idx: number) => {
    setTiles((prev) => {
      const target = prev[idx];
      if (!target) return prev;
      const clone: PageTile = {
        ...target,
        uid: `${target.docId}-dup-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      };
      const copy = [...prev];
      copy.splice(idx + 1, 0, clone);
      return copy;
    });
    notify("Duplicated " + itemName, "info");
  };

  const deleteTile = (uid: string) => {
    setTiles((prev) => prev.filter((t) => t.uid !== uid));
  };

  const deleteSelectedTiles = () => {
    if (selectedCount === 0) return;
    setTiles((prev) => prev.filter((t) => !t.selected));
    notify(`Removed ${selectedCount} selected ${itemName}${selectedCount === 1 ? "" : "s"}`, "info");
  };

  const reverseTiles = () => {
    if (tiles.length < 2) return;
    setTiles((prev) => [...prev].reverse());
    notify("Reversed " + itemName + " order", "info");
  };

  const toggleSelect = (uid: string) => {
    setTiles((prev) =>
      prev.map((t) => (t.uid === uid ? { ...t, selected: !t.selected } : t))
    );
  };

  const handleExportPdf = async (onlySelected: boolean, prepare = false) => {
    const subset = onlySelected ? tiles.filter((t) => t.selected) : tiles;
    if (subset.length === 0) {
      notify("No pages selected to export", "warn");
      return;
    }
    setBusy(true);
    if (!prepare) setExporting(onlySelected ? "selected" : "all");
    try {
      const cached = onlySelected === selectedOnly ? preview?.bytes : undefined;
      const pdfBytes = cached ?? await assemblePdfDocument(docsMap, subset, {
        watermarkText, layout: activeLayout,
      });
      const filename = onlySelected
        ? "weiber-extracted.pdf"
        : "weiber-assembled.pdf";
      const file = new File([pdfBytes.slice()], filename, { type: "application/pdf" });
      if (prepare) {
        setPrepared({ file, tiles, watermarkText, layout: activeLayout });
        return;
      }
      downloadBlob(file, filename);
      notify(`Exported ${filename} (${pageCount(subset, activeLayout)} pages)`, "success");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to assemble PDF",
        "warn"
      );
    } finally {
      setBusy(false);
      setExporting(null);
    }
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        multiple
        accept={preset.accept}
        className="sr-only"
        onChange={(e) => {
          const list = e.target.files ? Array.from(e.target.files) : [];
          void appendFiles(list);
          e.target.value = "";
        }}
      />

      {/* Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>{preset.addLabel}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGenerateSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Generate Sample PDF</span>
          </button>

          {tiles.length > 0 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setTiles((prev) =>
                    prev.map((t) => ({
                      ...t,
                      rotationDelta: (t.rotationDelta + 90) % 360,
                    }))
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <RotateCw className="size-3.5" />
                <span>Rotate All</span>
              </button>

              {tiles.length > 1 && (
                <button
                  type="button"
                  onClick={reverseTiles}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <ArrowDownUp className="size-3.5" />
                  <span>Reverse Order</span>
                </button>
              )}

              {selectedCount > 0 && selectedCount < tiles.length && (
                <button
                  type="button"
                  onClick={deleteSelectedTiles}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--rose)]/30 bg-[var(--rose)]/10 px-3 py-1.5 text-xs font-medium text-[var(--rose)] hover:bg-[var(--rose)]/15"
                >
                  <Trash2 className="size-3.5" />
                  <span>Delete Selected ({selectedCount})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setView("grid");
                  setLayout(defaultLayout);
                  setWatermarkText("");
                  setDocs([]);
                  resetTiles([]);
                  setPrepared(null);
                  setError(null);
                  onClearStagedInput();
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
              >
                <Trash2 className="size-3.5" />
                <span>Clear</span>
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedCount > 0 && selectedCount < tiles.length && (
            <ProgressButton
              label={exporting === "selected" ? "Creating PDF…" : ""}
              disabled={busy}
              run={() => void handleExportPdf(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)]"
            >
              <Download className="size-3.5" />
              <span>Export Selected ({merge ? selectedCount : pageCount(tiles.filter(t => t.selected), activeLayout)})</span>
            </ProgressButton>
          )}

          <ProgressButton
            label={exporting === "all" ? "Creating PDF…" : ""}
            disabled={busy || tiles.length === 0}
            run={() => void handleExportPdf(false)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Download className="size-3.5" />
            <span>
              {preset.exportLabel} ({merge ? tiles.length + (tiles.length === 1 ? " PDF" : " PDFs") : pageCount(tiles, activeLayout)})
            </span>
          </ProgressButton>
        </div>
      </div>

      <div className="wb-editor">
        <HistoryButtons history={history} disabled={busy} />
        {tiles.length > 0 && !busy && <ToolChainBar currentSlug="pdf-studio"
          file={prepared?.tiles === tiles && prepared.watermarkText === watermarkText && prepared.layout === activeLayout ? prepared.file : null}
          onPrepare={() => void handleExportPdf(false, true)} />}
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
            const list = Array.from(e.dataTransfer.files);
            void appendFiles(list);
          }}
          className={`min-h-[380px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {tiles.length === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                {preset.emptyTitle}
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                {preset.emptyBody}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FileUp className="size-3.5" />
                  {preset.addLabel}
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerateSample()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Try 3-Page Sample PDF
                </button>
              </div>
            </div>
          ) : (
            <>
            <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
              {(["grid", "all", ...(partial ? ["selected" as const] : [])] as const).map(mode => (
                <button type="button" key={mode} aria-pressed={(view === "selected" && !partial ? "all" : view) === mode}
                  onClick={() => setView(mode)}
                  className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 font-semibold aria-pressed:border-[var(--accent)] aria-pressed:bg-[var(--accent-soft)] aria-pressed:text-[var(--accent)]">
                  {mode === "grid" ? (strip ? "Arrange " + cardType + "s" : "Arrange") : mode === "all" ? "Preview PDF" : "Preview selected"}
                </button>
              ))}
              {view === "grid" && <label className="flex items-center gap-2 sm:ml-auto">Thumbnail size
                <input type="range" min="100" max="320" step="20" value={size}
                  className="w-24 accent-[var(--accent)]" onChange={e => setSize(Number(e.target.value))} />
              </label>}
            </div>
            {view !== "grid" ? <OutputPanel request={request} result={preview} /> : <>
            <p className="mb-4 text-xs leading-relaxed text-[var(--text-muted)]">
              {merge ? "Drag a PDF left or right, or use the arrows. Pages within each PDF stay in order."
                : strip ? (partial && selectedCount > 1
                  ? `Drag a thumbnail to move one ${itemName}, or use the grip on a checked card to move the ${selectedCount} selected ${itemName}s together.`
                  : `Drag ${itemName} thumbnails left or right, or use the arrows. Use the expand button to zoom in.`)
                : partial && selectedCount > 1
                ? "Drag the handle on a checked page to move the " + selectedCount + " selected pages together."
                : "Drag a handle to move a page. For group moves, check only the pages you want to move. Click a preview to enlarge it."}
            </p>
            <div ref={grid} aria-label={merge ? "PDF merge order" : strip ? cardType + " order" : undefined} role={strip ? "group" : undefined}
              className={strip ? "relative flex gap-3 overflow-x-auto overscroll-x-contain px-1 pt-1 pb-4" : "relative grid gap-3"} style={{
              gridTemplateColumns: strip ? undefined : "repeat(auto-fill,minmax(min(100%, " + (148 + size * .53) + "px), 1fr))",
              "--thumbnail-height": size + "px",
            } as React.CSSProperties}>
              {tiles.map((tile, idx) => (
                <div
                  key={tile.uid} data-page-id={tile.uid}
                  style={strip ? {
                    flex: "0 1 " + (146 + size * .42) + "px",
                    minWidth: "min(100%, " + (164 + size * .125) + "px)",
                  } : undefined}
                  onPointerDown={strip ? e => {
                    if (!(e.target as Element).closest("button, label, input")) start(e, tile);
                  } : undefined}
                  className={`min-w-0 flex flex-col justify-between rounded-2xl border p-3 transition-colors ${strip && tiles.length > 1 ? "cursor-grab select-none active:cursor-grabbing" : ""} ${marker[idx]} ${
                    tile.selected
                      ? "border-[var(--accent)]/60 bg-[var(--bg-elevated)]/60"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] opacity-70"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      {tiles.length > 1 && <span title="Drag to move" aria-hidden="true"
                        className="grid size-9 shrink-0 touch-none cursor-grab select-none place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent-soft)] active:cursor-grabbing"
                        onPointerDown={e => { e.stopPropagation(); start(e, tile, true); }}><GripVertical size={19} /></span>}
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                        <input
                          type="checkbox"
                          checked={tile.selected}
                          onChange={() => toggleSelect(tile.uid)}
                          className="size-4 accent-[var(--accent)]"
                        />
                        <span>{cardType} {idx + 1}</span>
                      </label>
                      {tile.rotationDelta !== 0 && (
                        <span className="rounded bg-[var(--amber-soft)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold text-[var(--amber)]">
                          +{tile.rotationDelta}°
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-col gap-2 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-center">
                      {strip ? <>
                        <div className="relative w-full touch-pan-y">
                          <PagePreview bytes={docsMap.get(tile.docId)!.bytes} page={tile.sourcePageIndex + 1}
                            image={tile.kind === "image"} rotation={tile.rotationDelta} />
                          <button type="button" aria-label={`Enlarge ${itemName} ${idx + 1}`} onClick={() => setZoom(idx)}
                            className="absolute top-1 right-1 grid size-8 place-items-center rounded-lg bg-[var(--bg-surface)] text-[var(--accent)] shadow-sm">
                            <Maximize2 size={15} />
                          </button>
                        </div>
                        <p className="w-full line-clamp-2 text-xs font-semibold [overflow-wrap:anywhere]" title={tile.docName}>{tile.docName}</p>
                        {!organize && <p className="text-xs text-[var(--text-muted)]">
                          {imageOrder ? formatBytes(docsMap.get(tile.docId)!.bytes.byteLength)
                            : tile.wholePdfPages + (tile.wholePdfPages === 1 ? " page" : " pages")}
                        </p>}
                      </> : <>
                        <button type="button" aria-label={"Enlarge page " + (idx + 1)} onClick={() => setZoom(idx)}
                          className="group relative block w-full cursor-zoom-in">
                          <Maximize2 size={15} className="absolute right-1 top-1 text-[var(--accent)] opacity-60 group-hover:opacity-100" />
                          <PagePreview bytes={docsMap.get(tile.docId)!.bytes} page={tile.sourcePageIndex + 1}
                          image={tile.kind === "image"} rotation={tile.rotationDelta} />
                        </button>
                        <p className="w-full truncate font-[family-name:var(--font-mono)] text-[11px] font-medium text-[var(--text-primary)]">
                          {tile.docName}
                        </p>
                      </>}
                      {cardType === "Page" && <p className="text-[11px] text-[var(--text-muted)]">
                        {tile.kind === "pdf"
                          ? `Source p.${tile.sourcePageIndex + 1} · ${tile.widthPt}×${tile.heightPt} pt`
                          : "Embedded Image"}
                      </p>}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-1 border-t border-[var(--border-subtle)] pt-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveTile(idx, -1)}
                        aria-label={`Move ${itemName} ${idx + 1} left`}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35"
                      >
                        <ArrowLeft className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === tiles.length - 1}
                        onClick={() => moveTile(idx, 1)}
                        aria-label={`Move ${itemName} ${idx + 1} right`}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35"
                      >
                        <ArrowRight className="size-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => rotateTile(tile.uid)}
                        aria-label={`Rotate ${itemName} ${idx + 1}`}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        <RotateCw className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateTile(idx)}
                        aria-label={`Duplicate ${itemName} ${idx + 1}`}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        <CopyPlus className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTile(tile.uid)}
                        aria-label={`Delete ${itemName} ${idx + 1}`}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:border-[var(--rose)] hover:text-[var(--rose)]"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {zoom !== null && tiles[zoom] && <EnlargedPage cardType={cardType} tiles={tiles} docs={docsMap} initial={zoom} close={() => setZoom(null)} />}
            </>}
            </>
          )}
        </div>

        {/* Right Rail: Document Stats & Watermark */}
        <aside className="space-y-6 bg-[var(--bg-elevated)]/40 p-5">
          {imagesOnly && <LayoutControls value={layout} change={next => {
            setLayout(next);
            if (view === "grid") setView("all");
          }} />}
          <div>
            <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Assembly Summary
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                <p className="text-[11px] text-[var(--text-muted)]">{merge ? "PDF files" : imageOrder ? "Images" : "Source Docs"}</p>
                <p className="mt-0.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                  <Odometer value={merge || imageOrder ? tiles.length : new Set(tiles.map((tile) => tile.docId)).size} />
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                <p className="text-[11px] text-[var(--text-muted)]">Output Pages</p>
                <p className="mt-0.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                  <Odometer value={pageCount(tiles, activeLayout)} />
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="pdf-watermark"
              className="block font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Optional Watermark
            </label>
            <input
              id="pdf-watermark"
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              placeholder="e.g. CONFIDENTIAL"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <p className="text-[11px] text-[var(--text-muted)]">
              Stamped diagonally across all exported pages on export.
            </p>
          </div>

          {tiles.length > 0 && (
            <div className="space-y-2">
              <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Quick Selection
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setTiles((prev) => prev.map((t) => ({ ...t, selected: true })))
                  }
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTiles((prev) =>
                      prev.map((t) => ({ ...t, selected: false }))
                    )
                  }
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Clear Sel.
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTiles((prev) =>
                      prev.map((t, i) => ({ ...t, selected: i % 2 === 0 }))
                    )
                  }
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Odd {cardType}s
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTiles((prev) =>
                      prev.map((t, i) => ({ ...t, selected: i % 2 === 1 }))
                    )
                  }
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Even {cardType}s
                </button>
              </div>
            </div>
          )}
        </aside>
      </WorkspaceSplit>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {busy
            ? "Processing PDF in memory…"
            : `${tiles.length} ${strip ? itemName : "item"}${tiles.length === 1 ? "" : "s"} · ${selectedCount} selected · ${pageCount(tiles, activeLayout)} output pages`}
        </span>
        <span className="text-[var(--text-muted)]">
          Assembled locally via pdf-lib · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
