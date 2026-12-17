"use client";

import {
  useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Download, Share2, SlidersHorizontal, X } from "lucide-react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import { exportName, imageFormat, shareFile } from "@/lib/imageExport";
import type { ImageEncodeResult } from "@/lib/imageTools";
import { useApp } from "./AppContext";
import { ImageDock } from "./WorkspaceSplit";
import { Preview } from "./ImageComparison";
import styles from "./ImageActions.module.css";

const phone = "(max-width: 767px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia?.(phone);
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}

function usePhone() {
  return useSyncExternalStore(subscribe, () => !!window.matchMedia?.(phone).matches, () => false);
}

type Output = { source: File | null; result: ImageEncodeResult | null; error?: string | null };

function Summary({ result }: { result: ImageEncodeResult }) {
  return <span>{imageFormat(result)?.label} · {result.width} × {result.height} px · {formatBytes(result.blob.size)}</span>;
}

// Some phone keyboards shrink the visual viewport without resizing the layout.
function useSheet(open: boolean) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const sheet = dialog.current;
    const viewport = window.visualViewport;
    if (!sheet || !viewport || !open) return;

    function fit() {
      if (!viewport || !sheet) return;
      const keyboard = viewport.scale === 1 && window.innerHeight - viewport.height > 100;
      const inset = keyboard ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
      sheet.style.setProperty("--keyboard", inset + "px");
      sheet.style.setProperty("--available", keyboard ? viewport.height + "px" : "100dvh");
      sheet.toggleAttribute("data-keyboard", keyboard);
      const field = document.activeElement;
      if (keyboard && field instanceof HTMLInputElement && sheet.contains(field)) {
        field.scrollIntoView({ block: "nearest" });
      }
    }

    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, [open]);
  return dialog;
}

export function ImageControls({ className, children, ...output }: Output & { className: string; children: ReactNode }) {
  const aside = <aside className={className}>{children}</aside>;
  return usePhone() ? <ControlSheet {...output}>{aside}</ControlSheet> : aside;
}

function ControlSheet({ source, result, error, children }: Output & { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const dialog = useSheet(open);
  return <>
    <button type="button" data-open-controls className={styles.adjust} aria-haspopup="dialog"
      onClick={() => { dialog.current?.showModal(); setOpen(true); }}>
      <SlidersHorizontal size={17} /> Adjust settings
    </button>
    <dialog ref={dialog} aria-label="Image controls" className={styles.sheet}
      onClose={() => setOpen(false)}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className={styles.panel}>
        <div className={styles.head}>
          <h2>Controls</h2>
          <button type="button" onClick={() => dialog.current?.close()}>Done</button>
        </div>
        {open && source && <div className={styles.live}>
          <div className={styles.preview}>
            {result && <Preview blob={result.blob} label="Live output" />}
          </div>
          <div role="status">{result ? <Summary result={result} /> : error || "Updating preview…"}</div>
        </div>}
        <div className={styles.scroll}>{children}</div>
      </div>
    </dialog>
  </>;
}

function ExportDialog({ result, stem, extension, dismiss }: {
  result: ImageEncodeResult; stem: string; extension: string; dismiss: () => void;
}) {
  const { notify } = useApp();
  const dialog = useSheet(true);
  const [name, setName] = useState(stem);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const filename = exportName(name, extension);
  const file = useMemo(() => shareFile(result, filename), [result, filename]);

  useEffect(() => { dialog.current?.showModal(); }, [dialog]);

  async function share() {
    if (!file || busy) return;
    setBusy(true);
    setError("");
    try {
      await navigator.share({ files: [file] });
      dialog.current?.close();
    } catch (reason) {
      if (!(reason instanceof Error && reason.name === "AbortError")) {
        setError("Sharing is unavailable. Download the file instead.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className={styles.sheet} aria-label="Export image" onClose={dismiss}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <form className={styles.panel} onSubmit={(event) => {
        event.preventDefault();
        if (!filename || busy) return;
        try {
          downloadBlob(result.blob, filename);
          dialog.current?.close();
          notify("Download started · " + filename, "success");
        } catch {
          setError("Download failed. Check your browser settings and try again.");
        }
      }}>
        <div className={styles.head}>
          <h2>Export image</h2>
          <button type="button" aria-label="Close export" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        <div className={styles.scroll}>
          <div className={styles.file}>
            <Preview blob={result.blob} label="Export preview" />
            <Summary result={result} />
          </div>
          <label className={styles.name}>
            File name
            <span><input value={name} disabled={busy} autoComplete="off" spellCheck={false}
              aria-label="File name" aria-describedby="export-filename" aria-invalid={!filename}
              onChange={(e) => { setName(e.target.value); setError(""); }} />
              <b>.{extension}</b></span>
          </label>
          <p id="export-filename">{filename || "Enter a file name."}</p>
          {error && <p role="alert">{error}</p>}
        </div>
        <div className={styles.footer}>
          {file && <button type="button" disabled={busy} onClick={() => void share()}>
            <Share2 size={17} />{busy ? "Sharing…" : "Share"}
          </button>}
          <button type="submit" disabled={!filename || busy}><Download size={17} /> Download</button>
        </div>
      </form>
    </dialog>
  );
}

export function ImageActions({ source, result, suffix = "", label }: Output & { suffix?: string; label: string }) {
  const { notify } = useApp();
  const dock = useContext(ImageDock);
  const mobile = usePhone();
  const [editing, setEditing] = useState<ImageEncodeResult | null>(null);
  const format = result && imageFormat(result);
  const ready = !!(source && result && format);
  const stem = (source?.name.replace(/\.[^.]+$/, "") || "image") + suffix;
  const filename = format && (exportName(stem, format.ext) || "image." + format.ext);
  if (editing && editing !== result) setEditing(null);
  return <>
    {mobile && dock ? createPortal(
      <button type="button" aria-haspopup="dialog" className={styles.export} disabled={!ready}
        onClick={() => setEditing(result)}><Download />Export</button>, dock
    ) : (
      <div className={styles.quick}>
        <button type="button" disabled={!ready} onClick={() => {
          if (!result || !filename) return;
          try {
            downloadBlob(result.blob, filename);
            notify("Download started · " + filename, "success");
          } catch {
            notify("Download failed. Check your browser settings and try again.", "warn");
          }
        }}><Download size={15} />{label}</button>
        <button type="button" disabled={!ready} aria-label="Export options" title="Export options"
          aria-haspopup="dialog" onClick={() => setEditing(result)}><ChevronDown size={16} /></button>
      </div>
    )}
    {editing && ready && <ExportDialog result={result} stem={stem} extension={format.ext} dismiss={() => setEditing(null)} />}
  </>;
}
