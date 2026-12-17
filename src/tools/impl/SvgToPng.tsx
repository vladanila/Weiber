"use client";

import { Copy, Download, Image as ImageIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard, downloadBlob } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <rect width="120" height="120" rx="28" fill="#0f766e" />
  <circle cx="60" cy="60" r="32" fill="#f7f6f2" />
  <path d="M48 60l8 8 18-18" stroke="#0f766e" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;

export default function SvgToPng({ stagedInput, notify }: ToolComponentProps) {
  const [svgCode, setSvgCode] = useState<string>(() =>
    stagedInput?.mode === "text" && stagedInput.text?.includes("<svg")
      ? stagedInput.text
      : SAMPLE_SVG
  );
  const [scale, setScale] = useState(2);

  const jsxSnippet = useMemo(
    () =>
      svgCode
        .replace(/stroke-width=/g, "strokeWidth=")
        .replace(/stroke-linecap=/g, "strokeLinecap=")
        .replace(/stroke-linejoin=/g, "strokeLinejoin="),
    [svgCode]
  );

  const handleExportPng = () => {
    const blob = new Blob([svgCode], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const w = (img.naturalWidth || 256) * scale;
      const h = (img.naturalHeight || 256) * scale;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        c.toBlob((png) => {
          if (png) {
            downloadBlob(png, `weiber-svg-${scale}x.png`);
            notify(`Exported ${w}×${h} PNG`, "success");
          }
        }, "image/png");
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      notify("Invalid SVG markup", "warn");
    };
    img.src = url;
  };

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <ImageIcon className="size-4 text-[var(--accent)]" />
          <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
            {([1, 2, 4] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScale(s)}
                className={`rounded-lg px-2.5 py-1 font-[family-name:var(--font-mono)] font-semibold ${
                  scale === s ? "bg-[var(--bg-surface)] text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                }`}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              const ok = await copyToClipboard(jsxSnippet);
              notify(ok ? "Copied React JSX" : "Clipboard unavailable", ok ? "success" : "warn");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold"
          >
            <Copy className="size-3.5" />
            <span>Copy JSX</span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            <Download className="size-3.5" />
            <span>Export PNG ({scale}×)</span>
          </button>
        </div>
      </div>

      <textarea
        value={svgCode}
        onChange={(e) => setSvgCode(e.target.value)}
        rows={9}
        spellCheck={false}
        className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
      />
    </div>
  );
}
