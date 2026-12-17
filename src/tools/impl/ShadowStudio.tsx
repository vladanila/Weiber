"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

const PRESETS = [
  { id: "soft", label: "Soft Card", x: 0, y: 12, blur: 28, spread: -8, opacity: 14, radius: 18, inset: false },
  { id: "float", label: "Elevated Modal", x: 0, y: 24, blur: 52, spread: -12, opacity: 24, radius: 24, inset: false },
  { id: "brutal", label: "Crisp Offset", x: 6, y: 6, blur: 0, spread: 0, opacity: 85, radius: 12, inset: false },
  { id: "recessed", label: "Inner Inset", x: 0, y: 2, blur: 10, spread: 0, opacity: 18, radius: 16, inset: true },
] as const;

export default function ShadowStudio({ notify }: ToolComponentProps) {
  const [x, setX] = useState(0);
  const [y, setY] = useState(14);
  const [blur, setBlur] = useState(32);
  const [spread, setSpread] = useState(-8);
  const [opacity, setOpacity] = useState(18);
  const [radius, setRadius] = useState(20);
  const [inset, setInset] = useState(false);

  const shadowValue = useMemo(
    () =>
      `${inset ? "inset " : ""}${x}px ${y}px ${blur}px ${spread}px rgba(15, 23, 42, ${(opacity / 100).toFixed(2)})`,
    [inset, x, y, blur, spread, opacity]
  );

  const cssBlock = useMemo(
    () => `border-radius: ${radius}px;\nbox-shadow: ${shadowValue};`,
    [radius, shadowValue]
  );

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setX(p.x);
                setY(p.y);
                setBlur(p.blur);
                setSpread(p.spread);
                setOpacity(p.opacity);
                setRadius(p.radius);
                setInset(p.inset);
              }}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
            >
              {p.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            void copyToClipboard(cssBlock).then((ok) =>
              notify(ok ? "Copied box-shadow CSS" : "Clipboard unavailable", ok ? "success" : "warn")
            );
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy CSS</span>
        </button>
      </div>

      <WorkspaceSplit initial={310}>
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--border-subtle)] p-6 lg:border-b-0 lg:border-r">
          <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[#faf9f5] p-8">
            <div
              className="flex h-36 w-56 flex-col items-center justify-center border border-black/5 bg-white p-4 text-center"
              style={{
                borderRadius: `${radius}px`,
                boxShadow: shadowValue,
              }}
            >
              <span className="text-sm font-bold text-[#18181b]">Shadow Preview</span>
              <span className="mt-1 font-[family-name:var(--font-mono)] text-[11px] text-[#71717a]">
                {radius}px radius · {blur}px blur
              </span>
            </div>
          </div>

          <pre className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]">
            {cssBlock}
          </pre>
        </div>

        <aside className="space-y-3.5 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          {[
            { label: "Offset X", min: -40, max: 40, val: x, unit: "px", set: setX },
            { label: "Offset Y", min: -40, max: 60, val: y, unit: "px", set: setY },
            { label: "Blur Radius", min: 0, max: 96, val: blur, unit: "px", set: setBlur },
            { label: "Spread", min: -24, max: 32, val: spread, unit: "px", set: setSpread },
            { label: "Shadow Opacity", min: 2, max: 95, val: opacity, unit: "%", set: setOpacity },
            { label: "Border Radius", min: 0, max: 48, val: radius, unit: "px", set: setRadius },
          ].map((ctl) => (
            <div key={ctl.label} className="space-y-1">
              <div className="flex justify-between font-semibold">
                <span className="text-[var(--text-primary)]">{ctl.label}</span>
                <span className="font-[family-name:var(--font-mono)] text-[var(--accent)]">
                  {ctl.val}{ctl.unit}
                </span>
              </div>
              <input
                type="range"
                min={ctl.min}
                max={ctl.max}
                value={ctl.val}
                onChange={(e) => ctl.set(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </div>
          ))}

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
            <span className="font-medium text-[var(--text-primary)]">Inset Shadow</span>
            <input
              type="checkbox"
              checked={inset}
              onChange={(e) => setInset(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
          </label>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
