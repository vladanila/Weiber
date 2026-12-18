"use client";

import { useEffect, useRef, useState } from "react";
import { getPdfJs } from "@/lib/pdfRasterTools";

// Share one PDF.js document across visible thumbnails without transferring the export buffer.
async function openDocument(bytes: Uint8Array) {
  const pdf = await getPdfJs();
  return pdf.getDocument({ data: bytes.slice() });
}

const documents = new WeakMap<Uint8Array, { task: ReturnType<typeof openDocument>; users: number }>();

function acquire(bytes: Uint8Array) {
  const entry = documents.get(bytes) ?? { task: openDocument(bytes), users: 0 };
  documents.set(bytes, entry);
  entry.users++;
  return {
    task: entry.task,
    release() {
      if (--entry.users === 0) {
        documents.delete(bytes);
        void entry.task.then(task => task.destroy()).catch(() => {});
      }
    },
  };
}

type Props = {
  bytes: Uint8Array;
  page: number;
  rotation?: number;
  image?: boolean;
  large?: boolean;
  onCount?: (count: number) => void;
};

export function PagePreview({ bytes, page, rotation = 0, image, large, onCount }: Props) {
  const host = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const box = host.current!;
    let stop: (() => void) | undefined;
    function start() {
      let active = true;
      const edge = large ? 1400 : 420;
      const canvas = document.createElement("canvas");
      canvas.className = "max-h-full max-w-full bg-white shadow-sm";
      const lease = image ? null : acquire(bytes);
      let cancel: (() => void) | undefined;
      box.textContent = "Loading preview…";
      async function paint() {
        if (lease) {
          const doc = await (await lease.task).promise;
          if (!active) return;
          onCount?.(doc.numPages);
          const sheet = await doc.getPage(page);
          if (!active) return;
          const base = sheet.getViewport({ scale: 1 });
          const viewport = sheet.getViewport({
            scale: edge / Math.max(1, base.width, base.height),
            rotation: (sheet.rotate + rotation) % 360,
          });
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          const job = sheet.render({ canvas, viewport });
          cancel = () => job.cancel();
          await job.promise;
        } else {
          const bitmap = await createImageBitmap(new Blob([bytes.slice()]), { imageOrientation: "none" });
          try {
            if (!active) return;
            const scale = edge / Math.max(bitmap.width, bitmap.height);
            const w = bitmap.width * scale, h = bitmap.height * scale;
            canvas.width = Math.ceil(rotation % 180 ? h : w);
            canvas.height = Math.ceil(rotation % 180 ? w : h);
            const ctx = canvas.getContext("2d")!;
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate(rotation * Math.PI / 180);
            ctx.drawImage(bitmap, -w / 2, -h / 2, w, h);
          } finally { bitmap.close(); }
        }
        if (active) box.replaceChildren(canvas);
      }
      void paint().catch(() => {
        if (active) box.textContent = "Preview unavailable";
      });
      return () => {
        active = false;
        cancel?.();
        lease?.release();
        box.replaceChildren();
      };
    }
    if (typeof IntersectionObserver === "undefined") return start();
    const observer = new IntersectionObserver(entries => {
      if (entries[entries.length - 1].isIntersecting) {
        stop ??= start();
      } else {
        stop?.();
        stop = undefined;
      }
    }, { rootMargin: "240px" });
    observer.observe(box);
    return () => { observer.disconnect(); stop?.(); };
  }, [bytes, page, rotation, image, large, onCount]);

  return <span ref={host} role="img" aria-label={image ? "Image preview" : "Page " + page + " preview"}
    className={"flex w-full items-center justify-center rounded-xl bg-[var(--bg-elevated)] p-2 text-xs text-[var(--text-muted)] " +
      (large ? "h-[clamp(260px,48vh,560px)]" : "h-[var(--thumbnail-height,10rem)]")} />;
}

export function DocumentPreview({ bytes, original }: { bytes: Uint8Array; original?: Uint8Array }) {
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const current = Math.min(page, count || 1);
  return <div className="w-full min-w-0 space-y-3 text-center text-xs font-semibold">
    <div className={original ? "grid gap-3 sm:grid-cols-2" : ""}>
      {original && <div>Original<PagePreview bytes={original} page={current} large /></div>}
      <div>{original ? "Compressed" : "Output preview"}
        <PagePreview bytes={bytes} page={current} large onCount={setCount} />
      </div>
    </div>
    {count > 1 && <div className="flex flex-wrap items-center justify-center gap-3">
      <button type="button" className="wb-button disabled:opacity-40" disabled={current <= 1}
        onClick={() => setPage(current - 1)}>Previous</button>
      <span aria-live="polite">Page {current} of {count}</span>
      <button type="button" className="wb-button disabled:opacity-40" disabled={current >= count}
        onClick={() => setPage(current + 1)}>Next</button>
    </div>}
  </div>;
}

type Builder = (file: File) => Promise<Uint8Array>;

export function LivePreview({ file, build }: { file: File; build: Builder }) {
  const [result, setResult] = useState<{ file: File; build: Builder; bytes?: Uint8Array }>();
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void build(file).then(bytes => {
        if (active) setResult({ file, build, bytes });
      }).catch(() => {
        if (active) setResult({ file, build });
      });
    }, 300);
    return () => { active = false; window.clearTimeout(timer); };
  }, [file, build]);
  const fresh = result?.file === file && result.build === build;
  if (fresh && !result.bytes) return <span role="status">Preview unavailable. Check the document and settings.</span>;
  return <div className="relative w-full" aria-busy={!fresh}>
    {!fresh && <span role="status" className="absolute inset-0 grid place-items-center text-xs">Updating preview…</span>}
    <div className={fresh ? "" : "invisible min-h-72"}>
      {result?.bytes && <DocumentPreview bytes={result.bytes} />}
    </div>
  </div>;
}
