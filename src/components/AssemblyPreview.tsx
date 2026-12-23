"use client";

import { useEffect, useRef, useState } from "react";
import { DocumentPreview, PagePreview } from "./PagePreview";
import { assemblePdfDocument, type PageTile, type SourceDocument } from "@/lib/pdfTools";
import { type ImageLayout, pageCount } from "@/lib/imageLayout";
import type { CardType } from "./usePageDrag";
import { formatBytes } from "@/data/catalog";

export type Assembly = {
  docs: Map<string, SourceDocument>;
  pages: PageTile[];
  watermarkText: string;
  layout?: ImageLayout;
};

export function useAssemblyPreview(request: Assembly, enabled: boolean) {
  const [result, setResult] = useState<{ request: Assembly; bytes?: Uint8Array; error?: string }>();
  useEffect(() => {
    if (!enabled || !request.pages.length) {
      const clear = window.setTimeout(() => setResult(undefined), 0);
      return () => window.clearTimeout(clear);
    }
    let active = true;
    const timer = window.setTimeout(() => {
      void assemblePdfDocument(request.docs, request.pages, request).then(bytes => {
        if (active) setResult({ request, bytes });
      }).catch(error => {
        if (active) setResult({ request, error: error instanceof Error ? error.message : "Preview unavailable" });
      });
    }, 240);
    return () => { active = false; window.clearTimeout(timer); };
  }, [request, enabled]);
  return result?.request === request ? result : undefined;
}

export function OutputPanel({ request, result }: {
  request: Assembly; result: ReturnType<typeof useAssemblyPreview>;
}) {
  const count = pageCount(request.pages, request.layout);
  return <section className="space-y-3" aria-label="PDF preview" aria-busy={!result}>
    <p className="text-center text-sm" role="status">
      {count} {count === 1 ? "page" : "pages"} · {result?.bytes ? formatBytes(result.bytes.length) : result?.error ?? "Building preview…"}
    </p>
    {result?.bytes ? <DocumentPreview bytes={result.bytes} /> : !result && <div className="h-[clamp(260px,48vh,560px)] rounded-xl bg-[var(--bg-elevated)]" />}
  </section>;
}

export function LayoutControls({ value, change }: { value: ImageLayout; change: (layout: ImageLayout) => void }) {
  const original = value.paper === "Original";
  const field = "mt-1 block w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5";
  return <fieldset className="space-y-3 text-xs">
    <legend className="mb-3 text-sm font-semibold">Image layout</legend>
    <label className="block">Paper size
      <select className={field} value={value.paper} onChange={e => change({ ...value, paper: e.target.value as ImageLayout["paper"] })}>
        {["A4", "Letter", "Legal", "Original"].map(p => <option key={p}>{p}</option>)}
      </select>
    </label>
    {!original && <>
      <label className="block">Orientation
        <select className={field} value={value.landscape ? "Landscape" : "Portrait"}
          onChange={e => change({ ...value, landscape: e.target.value === "Landscape" })}>
          <option>Portrait</option><option>Landscape</option>
        </select>
      </label>
      <label className="block">Images per page
        <select className={field} value={value.perPage}
          onChange={e => change({ ...value, perPage: Number(e.target.value) as ImageLayout["perPage"] })}>
          {[1, 2, 4, 6, 9].map(n => <option key={n}>{n}</option>)}
        </select>
      </label>
      <label className="block">Image sizing
        <select className={field} value={value.mode} onChange={e => change({ ...value, mode: e.target.value as ImageLayout["mode"] })}>
          <option>Fit</option><option>Fill</option><option>Original</option>
        </select>
      </label>
    </>}
    <label className="block">Margins · {value.margin} mm
      <input className="mt-2 block w-full accent-[var(--accent)]" type="range" min="0" max="40"
        value={value.margin} onChange={e => change({ ...value, margin: Number(e.target.value) })} />
    </label>
    <p className="leading-relaxed text-[var(--text-muted)]">
      {original ? "One image per page at 96 pixels per inch, plus margins." :
        value.mode === "Fit" ? "Shows each image in full. Empty space stays white." :
        value.mode === "Fill" ? "Fills each space by cropping the edges." : "Uses 96 pixels per inch. Oversized images are cropped."}
    </p>
  </fieldset>;
}

export function EnlargedPage({ tiles, docs, initial, close, cardType }: {
  cardType: CardType;
  tiles: PageTile[]; docs: Map<string, SourceDocument>; initial: number; close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(initial);
  const tile = tiles[index];
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} aria-label={cardType === "PDF" ? "PDF cover" : "Enlarged " + cardType.toLowerCase()} onCancel={close}
    className="m-auto w-[min(92vw,860px)] rounded-3xl bg-[var(--bg-surface)] p-5 text-[var(--text-primary)] shadow-xl backdrop:bg-black/60"
    onKeyDown={e => {
      if (e.key === "ArrowLeft" && index) setIndex(index - 1);
      if (e.key === "ArrowRight" && index < tiles.length - 1) setIndex(index + 1);
    }}>
    <div className="mb-3 flex items-center justify-between gap-3">
      <strong className="truncate">{tile.docName}</strong>
      <button type="button" className="wb-button" onClick={close}>Close</button>
    </div>
    <PagePreview bytes={docs.get(tile.docId)!.bytes} image={tile.kind === "image"} page={tile.sourcePageIndex + 1}
      rotation={tile.rotationDelta} large />
    <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
      <button type="button" className="wb-button" disabled={!index} onClick={() => setIndex(index - 1)}>Previous</button>
      <span aria-live="polite">{cardType} {index + 1} of {tiles.length}</span>
      <button type="button" className="wb-button" disabled={index === tiles.length - 1} onClick={() => setIndex(index + 1)}>Next</button>
    </div>
  </dialog>;
}
