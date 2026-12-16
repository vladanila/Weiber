"use client";

import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "@/lib/browser";
import { packFiles } from "@/lib/zipTools";
import { useApp } from "@/components/AppContext";

interface BatchZipProps {
  accept: string;
  filename: string;
  instructions: string;
  convert: (file: File) => Promise<{ name: string; blob: Blob }>;
}

export function BatchZipControl({ accept, filename, instructions, convert }: BatchZipProps) {
  const { notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const job = useRef(0);

  useEffect(() => () => { job.current++; }, []);

  const run = async () => {
    const id = ++job.current;
    const converted = [];
    try {
      // Process sequentially so only one file needs to be decoded at a time.
      for (const [index, file] of files.entries()) {
        setProgress(`Converting ${index + 1} of ${files.length}`);
        converted.push(await convert(file));
        if (id !== job.current) return;
      }
      setProgress("Creating ZIP…");
      const archive = await packFiles(converted);
      if (id !== job.current) return;
      downloadBlob(archive.blob, filename);
      notify(`Exported ${archive.count} files in ${filename}`, "success");
    } catch (err) {
      if (id === job.current) notify(err instanceof Error ? err.message : "Batch conversion failed", "warn");
    } finally {
      if (id === job.current) setProgress("");
    }
  };

  return (
    <details className="border-t border-[var(--border-subtle)] px-5 py-4 text-xs">
      <summary className="cursor-pointer font-semibold text-[var(--accent)]">Batch ZIP export</summary>
      <p className="my-3 text-[var(--text-secondary)]">{instructions}</p>
      <input ref={input} className="sr-only" type="file" multiple accept={accept}
        aria-label="Batch files" onChange={(e) => {
          setFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!!progress} onClick={() => input.current?.click()}
          className="rounded-lg border border-[var(--border-strong)] px-3 py-2">Choose batch files</button>
        <button type="button" disabled={!!progress || !files.length} onClick={run}
          className="rounded-lg bg-[var(--accent)] px-3 py-2 font-semibold text-[var(--accent-contrast)] disabled:opacity-50">
          Export ZIP ({files.length})
        </button>
        {files.length > 0 && <button type="button" className="underline" onClick={() => {
          job.current++;
          setFiles([]);
          setProgress("");
        }}>{progress ? "Cancel" : "Clear batch"}</button>}
        <span role="status">{progress}</span>
      </div>
      {files.length > 0 && <ul className="mt-2 max-h-32 overflow-y-auto text-[var(--text-secondary)]">
        {files.map((file, i) => <li key={i} className="truncate">{file.name}</li>)}
      </ul>}
    </details>
  );
}
