"use client";

import { Copy, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

const MIME_ENTRIES: Array<{ ext: string; mime: string; category: string }> = [
  { ext: ".png", mime: "image/png", category: "Image" },
  { ext: ".jpg / .jpeg", mime: "image/jpeg", category: "Image" },
  { ext: ".webp", mime: "image/webp", category: "Image" },
  { ext: ".avif", mime: "image/avif", category: "Image" },
  { ext: ".svg", mime: "image/svg+xml", category: "Image" },
  { ext: ".gif", mime: "image/gif", category: "Image" },
  { ext: ".ico", mime: "image/x-icon", category: "Image" },
  { ext: ".pdf", mime: "application/pdf", category: "Document" },
  { ext: ".json", mime: "application/json", category: "Data" },
  { ext: ".csv", mime: "text/csv", category: "Data" },
  { ext: ".xml", mime: "application/xml", category: "Data" },
  { ext: ".yaml / .yml", mime: "application/yaml", category: "Data" },
  { ext: ".txt", mime: "text/plain", category: "Text" },
  { ext: ".md", mime: "text/markdown", category: "Text" },
  { ext: ".html", mime: "text/html", category: "Web" },
  { ext: ".css", mime: "text/css", category: "Web" },
  { ext: ".js / .mjs", mime: "text/javascript", category: "Web" },
  { ext: ".wasm", mime: "application/wasm", category: "Web" },
  { ext: ".zip", mime: "application/zip", category: "Archive" },
  { ext: ".gz", mime: "application/gzip", category: "Archive" },
  { ext: ".mp3", mime: "audio/mpeg", category: "Audio" },
  { ext: ".wav", mime: "audio/wav", category: "Audio" },
  { ext: ".ogg", mime: "audio/ogg", category: "Audio" },
  { ext: ".mp4", mime: "video/mp4", category: "Video" },
  { ext: ".webm", mime: "video/webm", category: "Video" },
  { ext: ".woff2", mime: "font/woff2", category: "Font" },
];

export default function MimeLookup({ notify }: ToolComponentProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MIME_ENTRIES;
    return MIME_ENTRIES.filter(
      (item) =>
        item.ext.toLowerCase().includes(q) ||
        item.mime.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [query]);

  const handleCopy = async (value: string) => {
    const ok = await copyToClipboard(value);
    notify(ok ? `Copied ${value}` : "Clipboard unavailable", ok ? "success" : "warn");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl p-5 sm:p-6">
      <div className="relative mb-5">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search extension (.webp, .mjs) or MIME type (application/pdf)…"
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <div
            key={item.mime}
            className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                  {item.ext}
                </span>
                <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                  {item.category}
                </span>
              </div>
              <p className="mt-0.5 truncate font-[family-name:var(--font-mono)] text-xs text-[var(--accent)]">
                {item.mime}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy(item.mime)}
              aria-label={`Copy ${item.mime}`}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Copy className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
