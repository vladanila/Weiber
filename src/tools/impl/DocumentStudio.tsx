"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileUp, ShieldCheck, X } from "lucide-react";
import { classifyFileInput, formatBytes } from "@/data/catalog";
import { downloadBlob, downloadText } from "@/lib/browser";
import { useObjectUrl } from "@/lib/useObjectUrl";
import { comparePages, extractPictures, passwordCopy, readScan, selectPages, type Extracted } from "@/lib/documentMedia";
import { excelFile, findTables, type Sheet } from "@/lib/pdfSheets";
import { extractPdfTextByPage } from "@/lib/pdfRasterTools";
import type { ToolComponentProps } from "../types";
import styles from "./DocumentStudio.module.css";

const instructions: Record<string, [string, string]> = {
  "pdf-ocr": ["Recognise text", "For printed English. Review recognition errors before saving. The OCR engine and language data load from Weiber on first use."],
  "word-to-pdf": ["Create PDF", "A4 output with common text styles, simple tables and PNG or JPEG pictures. Complex layouts, fonts, headers and page breaks may differ. Save legacy .doc files as .docx first."],
  "pdf-to-excel": ["Find tables", "Uses gaps between selectable text columns. Review the rows below. Values are saved as text to preserve leading zeros."],
  "pdf-extract-images": ["Find images", "Save embedded raster pictures as PNG. Use PDF to Images for full pages, vector drawings or text."],
  "pdf-password": ["Protect PDF", "Keep your password somewhere safe. Weiber cannot recover it. Rewriting a signed PDF can invalidate signatures."],
  "pdf-compare": ["Compare pages", "Compares the visible pixels of matching page numbers. A shift in page layout can highlight many differences."],
};

function FilePicker({ file, accept, label, set }: { file?: File; accept: string; label: string; set: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return <div className={styles.picker} onDragOver={e => e.preventDefault()} onDrop={e => {
    e.preventDefault();
    if (e.dataTransfer.files[0]) set(e.dataTransfer.files[0]);
  }}>
    <input ref={input} type="file" hidden accept={accept} aria-label={label} onChange={e => {
      if (e.target.files?.[0]) set(e.target.files[0]);
      e.target.value = "";
    }} />
    <button type="button" onClick={() => input.current?.click()}>
      <FileUp size={24} aria-hidden="true" />
      <strong>{file?.name ?? label}</strong>
      <span>{file ? formatBytes(file.size) + " · Replace" : "Choose or drop a file"}</span>
    </button>
  </div>;
}

function Picture({ blob, label }: { blob: Blob; label: string }) {
  const url = useObjectUrl(blob);
  // eslint-disable-next-line @next/next/no-img-element
  return url && <img src={url} alt={label} loading="lazy" />;
}

function Tables({ sheets }: { sheets: Sheet[] }) {
  return <>{sheets.map(({ name, rows }) => <details key={name} open={name === sheets[0].name}>
    <summary>{name} · {rows.length} rows × {rows[0].length} columns</summary>
    <div className={styles.scroll}><table><tbody>{rows.slice(0, 50).map((row, i) =>
      <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>
    {rows.length > 50 && <p>Showing the first 50 rows. All rows will be exported.</p>}
  </details>)}</>;
}

type Output = { text: string } | { pictures: Extracted[] } | { sheets: Sheet[] } |
  { file: Extracted } | { comparison: Awaited<ReturnType<typeof comparePages>> };

export default function DocumentStudio({ tool, onRecordFile, notify, stagedInput, onClearStagedInput }: ToolComponentProps) {
  const slug = tool.slug;
  const compare = slug === "pdf-compare", protect = slug === "pdf-password", ocr = slug === "pdf-ocr";
  const word = slug === "word-to-pdf";
  const accept = word ? ".docx" : ocr ? ".pdf,.png,.jpg,.jpeg,.webp,.bmp" : ".pdf";
  const [file, setFile] = useState<File>();
  const [second, setSecond] = useState<File>();
  const [output, setOutput] = useState<Output>();
  const [range, setRange] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [unlock, setUnlock] = useState(false);
  const [highlights, setHighlights] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const job = useRef<AbortController | null>(null);
  const [action, hint] = instructions[slug];
  const name = file?.name.replace(/\.[^.]+$/, "") || "document";
  const hasRange = (ocr && file && classifyFileInput(file).kind === "pdf") ||
    slug === "pdf-to-excel" || slug === "pdf-extract-images";
  const comparison = output && "comparison" in output ? output.comparison : null;

  useEffect(() => () => job.current?.abort(), []);
  function resetResult() {
    setOutput(undefined);
    setError("");
    setStatus("");
  }
  function clearSecret() {
    setPassword("");
    setConfirmation("");
  }
  function choose(incoming: File, other = false) {
    if (job.current) return;
    if (!tool.accepts.includes(classifyFileInput(incoming).kind) ||
      (ocr && !/\.(pdf|png|jpe?g|bmp|webp)$/i.test(incoming.name) && !/^(application\/pdf|image\/(png|jpeg|bmp|webp))$/.test(incoming.type))) {
      setError("Choose a supported file (" + accept + ").");
      return;
    }
    resetResult();
    clearSecret();
    setRange("");
    if (other) setSecond(incoming);
    else setFile(incoming);
    if (!protect) onRecordFile(incoming, slug);
  }
  useEffect(() => {
    if (busy || stagedInput?.mode !== "file" || !stagedInput.file || stagedInput.targetSlug !== slug) return;
    const incoming = stagedInput.file;
    const timer = window.setTimeout(() => { choose(incoming); onClearStagedInput(); }, 0);
    return () => window.clearTimeout(timer);
  });

  function save(item: Extracted) {
    downloadBlob(item.blob, item.name);
    notify("Download started", "success");
  }
  async function task(work: (signal: AbortSignal) => Promise<void>) {
    if (job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setBusy(true);
    setError("");
    setStatus("Processing locally…");
    try {
      await work(controller.signal);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Could not process this file.");
    } finally {
      if (job.current === controller) {
        job.current = null;
        setBusy(false);
        setStatus("");
      }
    }
  }
  async function run(page = 1) {
    if (!file) return;
    await task(async signal => {
      if (!compare) setOutput(undefined);
      let next: Output;
      if (compare && second) next = { comparison: await comparePages(file, second, page) };
      else if (ocr) next = { text: await readScan(file, range, setStatus, signal) };
      else if (protect) {
        if (!unlock && password !== confirmation) throw new Error("The passwords do not match.");
        const blob = await passwordCopy(await file.arrayBuffer(), password, unlock, signal);
        next = { file: { name: name + (unlock ? "-unlocked.pdf" : "-protected.pdf"), blob } };
        clearSecret();
      } else {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (word) {
          const { wordToPdf } = await import("@/lib/wordPdf");
          next = { file: { name: name + ".pdf", blob: await wordToPdf(bytes) } };
        } else if (slug === "pdf-extract-images") next = { pictures: await extractPictures(bytes, range, setStatus, signal) };
        else {
          const pages = await extractPdfTextByPage(bytes, (n, total) => {
            signal.throwIfAborted();
            setStatus("Reading page " + n + " of " + total);
          });
          const sheets = findTables(selectPages(range, pages.length).map(n => pages[n - 1]));
          if (!sheets.length) throw new Error("No separated columns found. Scanned pages need OCR first.");
          next = { sheets };
        }
      }
      signal.throwIfAborted();
      setOutput(next);
    });
  }

  return <div className={styles.studio} aria-busy={busy}>
    <fieldset disabled={busy} className={styles.settings}>
      <div className={styles.top}>
        <strong>{tool.formatBadge}</strong>
        {(file || second) && <button type="button" onClick={() => {
          resetResult(); setFile(undefined); setSecond(undefined); setRange(""); clearSecret();
        }}><X size={15}/> Clear</button>}
      </div>
      <div className={styles.inputs}>
        <FilePicker file={file} accept={accept} set={f => choose(f)}
          label={compare ? "Original PDF" : word ? "Word document" : ocr ? "PDF or image" : "Choose PDF"} />
        {compare && <FilePicker file={second} accept=".pdf" set={f => choose(f, true)} label="Revised PDF" />}
      </div>
      {hasRange && <label>Pages <input type="text" placeholder="All pages, or 1, 3-5" value={range}
        onChange={e => { setRange(e.target.value); resetResult(); }} /></label>}
      {protect && <>
        <div className={styles.mode}>{["Protect", "Unlock"].map((title, i) =>
          <button type="button" key={title} aria-pressed={unlock === !!i} onClick={() => {
            resetResult(); clearSecret(); setUnlock(!!i);
          }}>{title}</button>)}</div>
        <div className={styles.inputs}>
          <label>{unlock ? "Current password" : "New password"}<input type="password" autoComplete="off"
            value={password} onChange={e => { setPassword(e.target.value); resetResult(); }}/></label>
          {!unlock && <label>Confirm password<input type="password" autoComplete="off"
            value={confirmation} onChange={e => { setConfirmation(e.target.value); resetResult(); }}/></label>}
        </div>
      </>}
      <p>{hint}</p>
      <div className={styles.actions}>
        <button type="button" className="wb-button wb-primary" disabled={!file || (compare && !second) || (protect && (!password || (!unlock && !confirmation)))}
          onClick={() => void run()}>{unlock ? "Unlock PDF" : action}</button>
        <span><ShieldCheck size={16}/> On this device</span>
      </div>
    </fieldset>
    {busy && <div role="status" className={styles.actions}>{status}
      {(ocr || protect || hasRange) && <button type="button" onClick={() => {
        job.current?.abort(); setStatus("Stopping after the current step…");
      }}>Cancel</button>}</div>}
    {error && <p role="alert">{error}</p>}
    {output && <fieldset disabled={busy} className={styles.results}>
      {"file" in output && <div className={styles.actions}>
        <strong>{output.file.name} · {formatBytes(output.file.blob.size)}</strong>
        <button type="button" className="wb-button wb-primary" onClick={() => save(output.file)}><Download/> Download PDF</button>
      </div>}
      {"text" in output && <>
        <label>Recognised text<textarea rows={12} value={output.text} onChange={e => setOutput({ text: e.target.value })}/></label>
        <div className={styles.actions}>
          <button type="button" className="wb-button wb-primary" disabled={!output.text.trim()} onClick={() => downloadText(output.text, name + ".txt")}>Download TXT</button>
          <button type="button" className="wb-button" disabled={!output.text.trim()} onClick={() => void task(async () => {
            const { wordDocument } = await import("@/lib/pdfWord");
            const text = output.text;
            const blob = await wordDocument([{ pageNumber: 1, text, charCount: text.length, wordCount: text.trim().split(/\s+/).length }], false, []);
            save({ name: name + ".docx", blob });
          })}>Download Word</button>
        </div>
      </>}
      {"sheets" in output && <>
        <div className={styles.actions}><strong>{output.sheets.length} {output.sheets.length === 1 ? "worksheet" : "worksheets"}</strong>
          <button type="button" className="wb-button wb-primary" onClick={() => void task(async () =>
            save({ name: name + ".xlsx", blob: excelFile(output.sheets) }))}>Download Excel</button>
        </div>
        <Tables sheets={output.sheets}/>
      </>}
      {"pictures" in output && <>
        <div className={styles.actions}><strong>{output.pictures.length} {output.pictures.length === 1 ? "picture" : "pictures"}</strong>
          <button type="button" className="wb-button wb-primary" onClick={() => void task(async () => {
            const { packFiles } = await import("@/lib/zipTools");
            save({ name: name + "-images.zip", blob: (await packFiles(output.pictures)).blob });
          })}>Download ZIP</button>
        </div>
        <div className={styles.gallery}>{output.pictures.map(pic =>
          <button type="button" key={pic.name} onClick={() => save(pic)}>
            <Picture blob={pic.blob} label={pic.name}/><span><Download size={14}/> {pic.name}</span>
          </button>)}</div>
      </>}
      {comparison && <>
        <div className={styles.actions}>
          <button type="button" className="wb-button" disabled={comparison.pageNumber === 1} onClick={() => void run(comparison.pageNumber - 1)}>Previous</button>
          <strong>Page {comparison.pageNumber} of {comparison.total}</strong>
          <button type="button" className="wb-button" disabled={comparison.pageNumber === comparison.total} onClick={() => void run(comparison.pageNumber + 1)}>Next</button>
          <label><input type="checkbox" checked={highlights} onChange={e => setHighlights(e.target.checked)} /> Highlight differences</label>
        </div>
        <p role="status">{comparison.changed ? comparison.changed.toLocaleString() + " changed preview pixels" : "No visible differences on this page"}</p>
        <div className={styles.inputs}>{(highlights ? comparison.marked : comparison.original).map((blob, i) =>
          <figure key={i}><figcaption>{i ? "Revised · blue" : "Original · red"}</figcaption>
            {comparison.pageNumber > comparison.counts[i] ? <p>Page missing</p> :
              <Picture blob={blob} label={i ? "Revised page" : "Original page"}/>}</figure>)}</div>
      </>}
    </fieldset>}
  </div>;
}
