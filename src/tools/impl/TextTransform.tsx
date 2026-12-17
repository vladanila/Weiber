"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { DraftBar } from "@/components/DraftRecovery";
import { parseSettings } from "@/components/ToolSettings";

import { Copy, Download, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { copyToClipboard, downloadText } from "@/lib/browser";
import {
  applyTextTransform,
  type TextTransformAction,
} from "@/lib/textTools";
import type { ToolComponentProps } from "@/tools/types";

const SAMPLE_LINES = `  weiber browser studio  
PDF Workbench
weiber browser studio

Archive Studio
  image compressor  
<b>Zero Server Uploads</b>`;

const TRANSFORM_BUTTONS: Array<{ id: TextTransformAction; label: string }> = [
  { id: "upper", label: "UPPERCASE" },
  { id: "lower", label: "lowercase" },
  { id: "title", label: "Title Case" },
  { id: "sentence", label: "Sentence case" },
  { id: "kebab", label: "kebab-case" },
  { id: "snake", label: "snake_case" },
  { id: "camel", label: "camelCase" },
  { id: "sort-asc", label: "Sort A → Z" },
  { id: "sort-desc", label: "Sort Z → A" },
  { id: "dedupe-lines", label: "Deduplicate Lines" },
  { id: "remove-empty", label: "Remove Blank Lines" },
  { id: "trim-spaces", label: "Trim Whitespace" },
  { id: "reverse-lines", label: "Reverse Lines" },
  { id: "strip-html", label: "Strip HTML Tags" },
];

export default function TextTransform({
  stagedInput,
  notify,
}: ToolComponentProps) {
  const [text, setText] = useState(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text
      : SAMPLE_LINES
  );
  const [lastAction, setLastAction] = useState<string | null>(null);

  const runTransform = (action: TextTransformAction, label: string) => {
    setText((prev) => applyTextTransform(prev, action));
    setLastAction(label);
    notify(`Applied ${label}`, "success");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <DraftBar scope="text-transform" value={{ text }}
        parse={(raw) => parseSettings({ text }, {}, raw)}
        apply={(draft) => {
          setText(draft.text);
          setLastAction(null);
        }} />
      {/* Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setText(SAMPLE_LINES);
              setLastAction(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Lines</span>
          </button>
          {text && (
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
            disabled={!text}
            onClick={() => {
              void copyToClipboard(text).then((ok) =>
                notify(ok ? "Copied transformed text" : "Clipboard unavailable", ok ? "success" : "warn")
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-45"
          >
            <Copy className="size-3.5" />
            <span>Copy</span>
          </button>
          <button
            type="button"
            disabled={!text}
            onClick={() => downloadText(text, "weiber-formatted.txt", "text/plain")}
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
            aria-label="Text to format or sort"
            rows={13}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste lists, labels, identifiers, or raw HTML text to transform…"
            className="h-full min-h-[290px] w-full resize-y rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <aside className="space-y-3 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            One-Click Transforms
          </p>
          <div className="grid grid-cols-2 gap-2">
            {TRANSFORM_BUTTONS.map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={!text}
                onClick={() => runTransform(btn.id, btn.label)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-45"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </aside>
      </WorkspaceSplit>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {lastAction ? `Last applied: ${lastAction}` : `${text.split(/\r?\n/).length} lines`}
        </span>
        <span className="text-[var(--text-muted)]">
          Transformed locally · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
