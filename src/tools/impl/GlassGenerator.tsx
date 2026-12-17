"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Copy, Sparkles } from "lucide-react";
import { useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

export default function GlassGenerator({ notify }: ToolComponentProps) {
  const [blur, setBlur] = useState(14);
  const [opacity, setOpacity] = useState(0.24);
  const [borderOpacity, setBorderOpacity] = useState(0.35);
  const [radius, setRadius] = useState(24);

  const css = [
    `background: rgba(255, 255, 255, ${opacity});`,
    `backdrop-filter: blur(${blur}px);`,
    `-webkit-backdrop-filter: blur(${blur}px);`,
    `border: 1px solid rgba(255, 255, 255, ${borderOpacity});`,
    `border-radius: ${radius}px;`,
  ].join("\n");

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <div data-workspace-bar className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
        <span className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
          <Sparkles className="size-4 text-[var(--accent)]" />
          Glassmorphism Preview
        </span>
        <button
          type="button"
          onClick={async () => {
            const ok = await copyToClipboard(css);
            notify(ok ? "Copied CSS rules" : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy CSS</span>
        </button>
      </div>

      <WorkspaceSplit initial={280} className="gap-6 p-5 sm:p-6">
        <div className="space-y-4">
          <div
            className="flex min-h-[240px] items-center justify-center rounded-2xl p-8"
            style={{
              background: "linear-gradient(135deg, #0f766e 0%, #6366f1 50%, #ec4899 100%)",
            }}
          >
            <div
              className="w-full max-w-sm p-6 text-white shadow-xl"
              style={{
                background: `rgba(255, 255, 255, ${opacity})`,
                backdropFilter: `blur(${blur}px)`,
                WebkitBackdropFilter: `blur(${blur}px)`,
                border: `1px solid rgba(255, 255, 255, ${borderOpacity})`,
                borderRadius: `${radius}px`,
              }}
            >
              <p className="font-[family-name:var(--font-display)] text-lg font-bold">
                Frosted Glass Card
              </p>
              <p className="mt-1 text-xs text-white/85">
                Live backdrop blur and translucent border preview.
              </p>
            </div>
          </div>

          <pre className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]">
            {css}
          </pre>
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          {[
            { label: "Blur", val: blur, set: setBlur, min: 0, max: 32, step: 1, unit: "px" },
            { label: "Opacity", val: opacity, set: setOpacity, min: 0.05, max: 0.85, step: 0.01, unit: "" },
            { label: "Border Alpha", val: borderOpacity, set: setBorderOpacity, min: 0, max: 0.9, step: 0.05, unit: "" },
            { label: "Radius", val: radius, set: setRadius, min: 0, max: 48, step: 2, unit: "px" },
          ].map((ctrl) => (
            <div key={ctrl.label} className="space-y-1.5">
              <div className="flex justify-between">
                <span className="font-semibold text-[var(--text-primary)]">{ctrl.label}</span>
                <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                  {ctrl.val}{ctrl.unit}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step}
                value={ctrl.val}
                onChange={(e) => ctrl.set(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </div>
          ))}
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
