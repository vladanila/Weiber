"use client";

import { Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import {
  formatHex,
  hslToRgb,
  parseHexColor,
  rgbToHsl,
  rgbToOklchString,
} from "@/lib/designTools";
import type { ToolComponentProps } from "@/tools/types";

export default function ColorConverter({
  stagedInput,
  notify,
}: ToolComponentProps) {
  const [hex, setHex] = useState(() => {
    if (stagedInput?.mode === "text" && stagedInput.text) {
      const parsed = parseHexColor(stagedInput.text);
      if (parsed) return formatHex(parsed);
    }
    return "#0F766E";
  });

  const rgb = useMemo(() => parseHexColor(hex) ?? { r: 15, g: 118, b: 110 }, [hex]);
  const hsl = useMemo(() => rgbToHsl(rgb), [rgb]);
  const oklch = useMemo(() => rgbToOklchString(rgb), [rgb]);

  const harmonies = useMemo(
    () => [
      { label: "Complementary", hex: formatHex(hslToRgb(hsl.h + 180, hsl.s, hsl.l)) },
      { label: "Analogous -30°", hex: formatHex(hslToRgb(hsl.h - 30, hsl.s, hsl.l)) },
      { label: "Analogous +30°", hex: formatHex(hslToRgb(hsl.h + 30, hsl.s, hsl.l)) },
      { label: "Triadic A", hex: formatHex(hslToRgb(hsl.h + 120, hsl.s, hsl.l)) },
      { label: "Triadic B", hex: formatHex(hslToRgb(hsl.h + 240, hsl.s, hsl.l)) },
    ],
    [hsl]
  );

  const formats = [
    { label: "HEX", value: formatHex(rgb) },
    { label: "RGB", value: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` },
    { label: "RGBA", value: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 1)` },
    { label: "HSL", value: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` },
    { label: "OKLCH", value: oklch },
  ];

  return (
    <div className="studio-card overflow-hidden rounded-3xl p-5 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="space-y-4">
          <div
            className="h-44 w-full rounded-2xl border border-[var(--border-strong)] shadow-xs"
            style={{ backgroundColor: formatHex(rgb) }}
          />
          <div className="flex items-center gap-3">
            <input
              type="color"
              aria-label="Pick base color"
              value={formatHex(rgb)}
              onChange={(e) => setHex(e.target.value.toUpperCase())}
              className="h-11 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-transparent p-0.5"
            />
            <input
              type="text"
              value={hex}
              onChange={(e) => setHex(e.target.value)}
              placeholder="#0F766E"
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5 text-xs">
            {[
              { label: "Hue", max: 360, val: hsl.h, unit: "°", set: (v: number) => setHex(formatHex(hslToRgb(v, hsl.s, hsl.l))) },
              { label: "Saturation", max: 100, val: hsl.s, unit: "%", set: (v: number) => setHex(formatHex(hslToRgb(hsl.h, v, hsl.l))) },
              { label: "Lightness", max: 100, val: hsl.l, unit: "%", set: (v: number) => setHex(formatHex(hslToRgb(hsl.h, hsl.s, v))) },
            ].map((s) => (
              <div key={s.label} className="space-y-1">
                <div className="flex justify-between font-semibold">
                  <span className="text-[var(--text-secondary)]">{s.label}</span>
                  <span className="font-[family-name:var(--font-mono)] text-[var(--text-primary)]">
                    {s.val}{s.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={s.max}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="w-full accent-[var(--accent)]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              CSS Color Formats
            </h2>
            {formats.map((f) => (
              <div
                key={f.label}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs"
              >
                <span className="w-16 font-[family-name:var(--font-mono)] font-semibold text-[var(--text-muted)]">
                  {f.label}
                </span>
                <span className="flex-1 truncate font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                  {f.value}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void copyToClipboard(f.value).then((ok) =>
                      notify(ok ? `Copied ${f.label}` : "Clipboard unavailable", ok ? "success" : "warn")
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  <Copy className="size-3" />
                  Copy
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Color Harmonies
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {harmonies.map((h) => (
                <button
                  key={h.label}
                  type="button"
                  onClick={() => setHex(h.hex)}
                  className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-left transition hover:border-[var(--accent)]"
                >
                  <span
                    className="size-8 shrink-0 rounded-lg border border-[var(--border-subtle)]"
                    style={{ backgroundColor: h.hex }}
                  />
                  <div className="min-w-0 text-xs">
                    <p className="truncate font-semibold text-[var(--text-primary)]">{h.hex}</p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">{h.label}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
