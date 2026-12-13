"use client";

import { ArrowLeftRight, Check, Copy, X } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import {
  buildShadeScale,
  contrastRatio,
  parseHexColor,
} from "@/lib/designTools";
import type { ToolComponentProps } from "@/tools/types";

export default function ContrastChecker({ notify }: ToolComponentProps) {
  const [fgHex, setFgHex] = useState("#0F766E");
  const [bgHex, setBgHex] = useState("#FAF9F5");

  const fgRgb = useMemo(() => parseHexColor(fgHex) ?? { r: 15, g: 118, b: 110 }, [fgHex]);
  const bgRgb = useMemo(() => parseHexColor(bgHex) ?? { r: 250, g: 249, b: 245 }, [bgHex]);
  const ratio = useMemo(() => contrastRatio(fgRgb, bgRgb), [fgRgb, bgRgb]);
  const scale = useMemo(() => buildShadeScale(fgRgb), [fgRgb]);

  const checks = [
    { label: "WCAG AA Normal (>= 4.5:1)", pass: ratio >= 4.5 },
    { label: "WCAG AA Large (>= 3.0:1)", pass: ratio >= 3.0 },
    { label: "WCAG AAA Normal (>= 7.0:1)", pass: ratio >= 7.0 },
    { label: "WCAG AAA Large (>= 4.5:1)", pass: ratio >= 4.5 },
  ];

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => {
            const tmp = fgHex;
            setFgHex(bgHex);
            setBgHex(tmp);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
        >
          <ArrowLeftRight className="size-3.5 text-[var(--accent)]" />
          <span>Swap Foreground / Background</span>
        </button>

        <button
          type="button"
          onClick={() => {
            const css = scale.map((s) => `--color-${s.step}: ${s.hex};`).join("\n");
            void copyToClipboard(css).then((ok) =>
              notify(ok ? "Copied CSS tint scale" : "Clipboard unavailable", ok ? "success" : "warn")
            );
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy Shade Scale</span>
        </button>
      </div>

      <div className="space-y-6 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: "Foreground (Text / Icon)", val: fgHex, set: setFgHex },
            { label: "Background Surface", val: bgHex, set: setBgHex },
          ].map((c) => (
            <div
              key={c.label}
              className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4"
            >
              <input
                type="color"
                aria-label={c.label}
                value={parseHexColor(c.val) ? c.val : "#000000"}
                onChange={(e) => c.set(e.target.value.toUpperCase())}
                className="h-11 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-transparent p-0.5"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-semibold text-[var(--text-primary)]">{c.label}</p>
                <input
                  type="text"
                  value={c.val}
                  onChange={(e) => c.set(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Contrast Preview + Score */}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div
            className="flex flex-col justify-between rounded-2xl border border-[var(--border-strong)] p-6"
            style={{ backgroundColor: bgHex, color: fgHex }}
          >
            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold uppercase tracking-wider opacity-80">
                Live Typography Contrast Preview
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold sm:text-3xl">
                Clean contrast makes interfaces effortless to read.
              </h2>
              <p className="mt-2 text-sm leading-relaxed">
                Standard body text at 14px–16px requires at least 4.5:1 under WCAG AA and 7.0:1 under WCAG AAA. Large bold headings above 18pt require 3.0:1.
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Contrast Ratio
              </p>
              <p className="mt-1 font-[family-name:var(--font-mono)] text-3xl font-bold text-[var(--text-primary)]">
                {ratio.toFixed(2)}:1
              </p>
            </div>

            <div className="space-y-2 pt-1">
              {checks.map((ch) => (
                <div
                  key={ch.label}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2"
                >
                  <span className="font-medium text-[var(--text-secondary)]">{ch.label}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-bold ${
                      ch.pass
                        ? "bg-[var(--emerald)]/15 text-[var(--emerald)]"
                        : "bg-[var(--rose)]/15 text-[var(--rose)]"
                    }`}
                  >
                    {ch.pass ? <Check className="size-3" /> : <X className="size-3" />}
                    {ch.pass ? "PASS" : "FAIL"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 9-Step Foreground Scale */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--text-muted)]">
            Generated 100–900 Tint &amp; Shade Scale (click to copy hex)
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
            {scale.map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => {
                  void copyToClipboard(s.hex).then((ok) =>
                    notify(ok ? `Copied ${s.hex}` : "Clipboard unavailable", ok ? "success" : "warn")
                  );
                }}
                className="group overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left transition hover:border-[var(--border-strong)]"
              >
                <div className="h-10 w-full" style={{ backgroundColor: s.hex }} />
                <div className="p-1.5 font-[family-name:var(--font-mono)] text-[10px]">
                  <p className="font-bold text-[var(--text-primary)]">{s.step}</p>
                  <p className="text-[var(--text-muted)]">{s.hex}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
