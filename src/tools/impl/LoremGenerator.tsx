"use client";

import { DecodeText, Odometer } from "@/components/MotionControls";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Copy, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import { generateDummyCopy } from "@/lib/textTools";
import type { ToolComponentProps } from "@/tools/types";

export default function LoremGenerator({ notify }: ToolComponentProps) {
  const [unit, setUnit] = useState<"paragraphs" | "sentences" | "words">("paragraphs");
  const [count, setCount] = useState(3);
  const [tone, setTone] = useState<"classic" | "studio">("classic");
  const [includeHeadings, setIncludeHeadings] = useState(false);
  const [seed, setSeed] = useState(1);

  const output = useMemo(
    () =>
      generateDummyCopy({
        unit,
        count,
        tone,
        includeHeadings,
        seed,
      }),
    [unit, count, tone, includeHeadings, seed]
  );

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => setSeed((s) => s + 1)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
        >
          <RefreshCw className="size-3.5 text-[var(--accent)]" />
          <span>Regenerate</span>
        </button>

        <button
          type="button"
          onClick={() => {
            void copyToClipboard(output).then((ok) =>
              notify(ok ? "Copied generated copy" : "Clipboard unavailable", ok ? "success" : "warn")
            );
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy Output</span>
        </button>
      </div>

      <WorkspaceSplit initial={290}>
        <div className="border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r">
          <DecodeText text={output} block>
            <textarea
              readOnly
              aria-label="Generated placeholder text"
              rows={12}
              value={output}
              className="h-full min-h-[280px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-sm leading-relaxed text-[var(--text-primary)]"
            />
          </DecodeText>
        </div>

        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Unit</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(["paragraphs", "sentences", "words"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={unit === u}
                  onClick={() => setUnit(u)}
                  className={`rounded-xl border py-2 font-medium capitalize ${
                    unit === u
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Count</span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                <Odometer value={count} />
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={unit === "words" ? 40 : 12}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Copy Style</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "classic", label: "Classic Latin" },
                  { id: "studio", label: "Product Copy" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={tone === t.id}
                  onClick={() => setTone(t.id)}
                  className={`rounded-xl border py-2 font-medium ${
                    tone === t.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {unit === "paragraphs" && (
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
              <span className="font-medium text-[var(--text-primary)]">Include Markdown Headings</span>
              <input
                type="checkbox"
                checked={includeHeadings}
                onChange={(e) => setIncludeHeadings(e.target.checked)}
                className="size-4 accent-[var(--accent)]"
              />
            </label>
          )}
        </aside>
      </WorkspaceSplit>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          <Odometer value={output.split(/\s+/).filter(Boolean).length} /> words generated
        </span>
        <span className="text-[var(--text-muted)]">Generated offline · 0 bytes uploaded</span>
      </div>
    </div>
  );
}
