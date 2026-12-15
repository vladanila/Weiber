"use client";

import { Copy, Maximize2 } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

export default function CssClamp({ notify }: ToolComponentProps) {
  const [minPx, setMinPx] = useState(16);
  const [maxPx, setMaxPx] = useState(40);
  const [minVw, setMinVw] = useState(375);
  const [maxVw, setMaxVw] = useState(1440);

  const formula = useMemo(() => {
    const slope = (maxPx - minPx) / Math.max(1, maxVw - minVw);
    const yAxis = minPx - slope * minVw;
    const minRem = (minPx / 16).toFixed(3).replace(/\.?0+$/, "");
    const maxRem = (maxPx / 16).toFixed(3).replace(/\.?0+$/, "");
    const yRem = (yAxis / 16).toFixed(3).replace(/\.?0+$/, "");
    const vw = (slope * 100).toFixed(3).replace(/\.?0+$/, "");
    return `clamp(${minRem}rem, ${yRem}rem + ${vw}vw, ${maxRem}rem)`;
  }, [minPx, maxPx, minVw, maxVw]);

  return (
    <div className="studio-card space-y-5 rounded-3xl p-5 sm:p-6">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Min Size (px)", val: minPx, set: setMinPx },
          { label: "Max Size (px)", val: maxPx, set: setMaxPx },
          { label: "Min Viewport (px)", val: minVw, set: setMinVw },
          { label: "Max Viewport (px)", val: maxVw, set: setMaxVw },
        ].map((f) => (
          <div key={f.label} className="space-y-1.5 text-xs">
            <label className="font-semibold text-[var(--text-primary)]">{f.label}</label>
            <input
              type="number"
              value={f.val}
              onChange={(e) => f.set(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs font-bold"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <Maximize2 className="size-4 text-[var(--accent)]" />
          <code className="font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--text-primary)]">
            font-size: {formula};
          </code>
        </div>
        <button
          type="button"
          onClick={async () => {
            const ok = await copyToClipboard(`font-size: ${formula};`);
            notify(ok ? "Copied clamp() CSS" : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy CSS</span>
        </button>
      </div>
    </div>
  );
}
