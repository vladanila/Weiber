"use client";

import { Code2, Copy, FileUp, Sparkles } from "lucide-react";
import { useRef, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

export default function ImageBase64({
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [dataUri, setDataUri] = useState<string>("");
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setFileName(file.name);
    onRecordFile(file, "image-base64");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setDataUri(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSample = async () => {
    const sample = await generateSamplePhotoFile();
    handleLoad(sample);
    notify("Encoded sample image to Data URI", "info");
  };

  const copySnippet = async (val: string, label: string) => {
    if (!val) return;
    const ok = await copyToClipboard(val);
    notify(ok ? `Copied ${label}` : "Clipboard unavailable", ok ? "success" : "warn");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          handleLoad(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>{fileName ? "Replace Image" : "Open Image"}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!dataUri}
            onClick={() => void copySnippet(dataUri, "Data URI")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
          >
            <Copy className="size-3.5" />
            <span>Copy Data URI</span>
          </button>
          <button
            type="button"
            disabled={!dataUri}
            onClick={() => void copySnippet(`<img src="${dataUri}" alt="${fileName ?? "image"}" />`, "<img> Tag")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-45"
          >
            <Code2 className="size-3.5" />
            <span>Copy &lt;img&gt;</span>
          </button>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {!dataUri ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center text-xs text-[var(--text-muted)]">
            Open any image to encode it into a Base64 Data URI, CSS url(), or inline &lt;img&gt; snippet.
          </div>
        ) : (
          <textarea
            readOnly
            rows={7}
            value={dataUri}
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]"
          />
        )}
      </div>
    </div>
  );
}
