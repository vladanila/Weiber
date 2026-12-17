"use client";

import { Metric } from "@/components/StudioFields";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { DraftBar } from "@/components/DraftRecovery";
import { parseSettings } from "@/components/ToolSettings";

import { Copy, Download, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard, downloadText } from "@/lib/browser";
import { analyzeTextMetrics } from "@/lib/textTools";
import type { ToolComponentProps } from "@/tools/types";

const SAMPLE_PROSE = `Weiber runs completely inside your browser tab without uploading any document or snippet to a server.

Use Word & Readability Counter to check article word count, sentence balance, estimated reading speed, speaking length, and most frequent keywords cleanly before publishing.`;

export default function WordCounter({
  stagedInput,
  notify,
}: ToolComponentProps) {
  const [text, setText] = useState(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text
      : SAMPLE_PROSE
  );

  const stats = useMemo(() => analyzeTextMetrics(text), [text]);

  const handleCopySummary = async () => {
    const summary = `Words: ${stats.words} | Characters: ${stats.characters} | Sentences: ${stats.sentences} | Reading: ${stats.readingMinutes} min`;
    const ok = await copyToClipboard(summary);
    notify(ok ? "Copied stats summary" : "Clipboard unavailable", ok ? "success" : "warn");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <DraftBar scope="word-counter" value={{ text }}
        parse={(raw) => parseSettings({ text }, {}, raw)}
        apply={(draft) => {
          setText(draft.text);
        }} />
      {/* Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setText(SAMPLE_PROSE)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Prose</span>
          </button>
          {text.length > 0 && (
            <button
              type="button"
              onClick={() => setText("")}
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
            onClick={() => void handleCopySummary()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Copy className="size-3.5" />
            <span>Copy Summary</span>
          </button>
          <button
            type="button"
            disabled={!text.trim()}
            onClick={() => {
              downloadText(text, "weiber-notes.txt", "text/plain");
              notify("Downloaded .txt file", "success");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
          >
            <Download className="size-3.5" />
            <span>Save .txt</span>
          </button>
        </div>
      </div>

      {/* Main Split */}
      <WorkspaceSplit initial={320}>
        <div className="border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r">
          <textarea
            aria-label="Text to count"
            rows={12}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste or type your essay, article, social post, or notes here…"
            className="h-full min-h-[280px] w-full resize-y rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: "Words", val: stats.words },
              { label: "Characters", val: stats.characters },
              { label: "No Spaces", val: stats.charactersNoSpaces },
              { label: "Sentences", val: stats.sentences },
              { label: "Paragraphs", val: stats.paragraphs },
              { label: "Lines", val: stats.lines },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
              >
                <p className="text-[11px] text-[var(--text-muted)]">{item.label}</p>
                <p className="mt-0.5 font-[family-name:var(--font-mono)] text-base font-bold text-[var(--text-primary)]">
                  <Metric value={item.val} />
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Reading Time</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                ~{stats.readingMinutes} min
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Speaking Time</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                ~{stats.speakingMinutes} min
              </p>
            </div>
          </div>

          {stats.topKeywords.length > 0 && (
            <div className="space-y-2">
              <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Top Keywords
              </p>
              <div className="flex flex-wrap gap-1.5">
                {stats.topKeywords.map((kw) => (
                  <span
                    key={kw.word}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-primary)]"
                  >
                    {kw.word} <span className="text-[var(--text-muted)]">×{kw.count}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </aside>
      </WorkspaceSplit>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {stats.words.toLocaleString()} words · {stats.characters.toLocaleString()} characters
        </span>
        <span className="text-[var(--text-muted)]">
          Counted live in browser memory · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
