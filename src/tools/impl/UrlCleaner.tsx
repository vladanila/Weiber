"use client";

import { Copy, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import { cleanTrackingUrl } from "@/lib/securityTools";
import type { ToolComponentProps } from "@/tools/types";

const SAMPLE_URLS = `https://example.com/articles/local-first-apps?page=2&utm_source=newsletter&utm_medium=email&utm_campaign=launch&fbclid=IwAR3xyz
https://video.example.org/watch?v=dQw4w9WgXcQ&si=tracking12345&gclid=CjwKCAiA`;

export default function UrlCleaner({
  stagedInput,
  notify,
}: ToolComponentProps) {
  const [rawInput, setRawInput] = useState(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text
      : SAMPLE_URLS
  );

  const results = useMemo(
    () =>
      rawInput
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map(cleanTrackingUrl),
    [rawInput]
  );

  const cleanedAll = useMemo(
    () => results.map((r) => r.cleaned).join("\n"),
    [results]
  );

  const totalRemoved = useMemo(
    () => results.reduce((sum, r) => sum + r.removedParams.length, 0),
    [results]
  );

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRawInput(SAMPLE_URLS)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Tracked URLs</span>
          </button>
          {rawInput && (
            <button
              type="button"
              onClick={() => setRawInput("")}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={!cleanedAll}
          onClick={() => {
            void copyToClipboard(cleanedAll).then((ok) =>
              notify(ok ? "Copied clean URL(s)" : "Clipboard unavailable", ok ? "success" : "warn")
            );
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Copy className="size-3.5" />
          <span>Copy Cleaned ({results.length})</span>
        </button>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <div className="space-y-1.5">
          <label htmlFor="url-cleaner-in" className="block text-xs font-semibold text-[var(--text-primary)]">
            Paste One or More URLs (one per line)
          </label>
          <textarea
            id="url-cleaner-in"
            rows={4}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder="https://example.com/?utm_source=..."
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="space-y-3">
          {results.map((item, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)] break-all">
                  {item.valid ? item.cleaned : `Invalid URL: ${item.original}`}
                </span>
                {item.valid && (
                  <button
                    type="button"
                    onClick={() => {
                      void copyToClipboard(item.cleaned).then((ok) =>
                        notify(ok ? "Copied clean URL" : "Clipboard unavailable", ok ? "success" : "warn")
                      );
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-primary)]"
                  >
                    <Copy className="size-3" />
                    Copy
                  </button>
                )}
              </div>

              {item.removedParams.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <span className="text-[11px] text-[var(--text-muted)]">Removed:</span>
                  {item.removedParams.map((p, i) => (
                    <span
                      key={i}
                      className="rounded border border-[var(--rose)]/30 bg-[var(--rose)]/10 px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--rose)] line-through"
                    >
                      {p.key}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          Removed {totalRemoved} tracking parameter(s)
        </span>
        <span className="text-[var(--text-muted)]">Parsed via native URL API · 0 requests made</span>
      </div>
    </div>
  );
}
