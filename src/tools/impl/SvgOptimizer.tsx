"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Copy, Download, FileUp, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { copyToClipboard, downloadText } from "@/lib/browser";
import { optimizeSvgMarkup } from "@/lib/designTools";
import type { ToolComponentProps } from "@/tools/types";

const SAMPLE_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Exported from Vector Editor v2 -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120.000 120.000" width="120" height="120">
  <rect x="12.500" y="12.500" width="95.000" height="95.000" rx="22.500" fill="#0f766e" />
  <circle cx="60.000" cy="60.000" r="24.250" fill="#faf9f5" />
</svg>`;

export default function SvgOptimizer({
  stagedInput,
  notify,
}: ToolComponentProps) {
  const [rawSvg, setRawSvg] = useState(() =>
    stagedInput?.mode === "text" && stagedInput.text?.includes("<svg")
      ? stagedInput.text
      : SAMPLE_SVG
  );
  const [stripComments, setStripComments] = useState(true);
  const [trimDecimals, setTrimDecimals] = useState(true);
  const [collapseWhitespace, setCollapseWhitespace] = useState(true);
  const [useCurrentColor, setUseCurrentColor] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const result = useMemo(
    () =>
      optimizeSvgMarkup(rawSvg, {
        stripComments,
        trimDecimals,
        collapseWhitespace,
        useCurrentColor,
      }),
    [rawSvg, stripComments, trimDecimals, collapseWhitespace, useCurrentColor]
  );

  const origBytes = useMemo(() => new Blob([rawSvg]).size, [rawSvg]);
  const outBytes = useMemo(() => new Blob([result.optimized]).size, [result.optimized]);
  const savedPct =
    origBytes > 0 ? Math.max(0, Math.round(((origBytes - outBytes) / origBytes) * 100)) : 0;

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept=".svg,image/svg+xml"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            void f.text().then((txt) => {
              setRawSvg(txt);
              notify(`Loaded ${f.name}`, "success");
            });
          }
          e.target.value = "";
        }}
      />

      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Open .svg</span>
          </button>
          <button
            type="button"
            onClick={() => setRawSvg(SAMPLE_SVG)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample SVG</span>
          </button>
          {rawSvg && (
            <button
              type="button"
              onClick={() => setRawSvg("")}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!result.optimized}
            onClick={() => {
              void copyToClipboard(result.optimized).then((ok) =>
                notify(ok ? "Copied optimized SVG" : "Clipboard unavailable", ok ? "success" : "warn")
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Copy className="size-3.5" />
            <span>Copy SVG</span>
          </button>
          <button
            type="button"
            disabled={!result.optimized}
            onClick={() =>
              downloadText(result.optimized, "weiber-optimized.svg", "image/svg+xml")
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            <Download className="size-3.5" />
            <span>Save .svg</span>
          </button>
        </div>
      </div>

      <WorkspaceSplit initial={300}>
        <div className="space-y-4 border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text-muted)]">Source Markup</span>
              <textarea
                rows={9}
                value={rawSvg}
                onChange={(e) => setRawSvg(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text-muted)]">Sanitized Vector Preview</span>
              <div className="flex h-[204px] items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
                {result.optimized.includes("<svg") ? (
                  <div
                    className="max-h-36 max-w-36 text-[var(--accent)] [&>svg]:h-full [&>svg]:max-h-36 [&>svg]:w-full"
                    dangerouslySetInnerHTML={{ __html: result.optimized }}
                  />
                ) : (
                  <span className="text-xs text-[var(--text-muted)]">Paste valid SVG markup</span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[var(--text-muted)]">Minified Output</span>
            <pre className="max-h-40 overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-primary)] whitespace-pre-wrap break-all">
              {result.optimized}
            </pre>
          </div>
        </div>

        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <p className="text-[11px] text-[var(--text-muted)]">Byte Reduction</p>
            <p className="mt-1 font-[family-name:var(--font-mono)] text-base font-bold text-[var(--accent)]">
              {formatBytes(origBytes)} → {formatBytes(outBytes)} (−{savedPct}%)
            </p>
            <p className="mt-1 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
              viewBox: {result.viewBox}
            </p>
          </div>

          {(
            [
              { label: "Strip XML & Comments", val: stripComments, set: setStripComments },
              { label: "Round Long Decimals (2dp)", val: trimDecimals, set: setTrimDecimals },
              { label: "Collapse Whitespace", val: collapseWhitespace, set: setCollapseWhitespace },
              { label: "Convert Fill to currentColor", val: useCurrentColor, set: setUseCurrentColor },
            ] as const
          ).map((opt) => (
            <label
              key={opt.label}
              className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5"
            >
              <span className="font-medium text-[var(--text-primary)]">{opt.label}</span>
              <input
                type="checkbox"
                checked={opt.val}
                onChange={(e) => opt.set(e.target.checked)}
                className="size-4 accent-[var(--accent)]"
              />
            </label>
          ))}
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
