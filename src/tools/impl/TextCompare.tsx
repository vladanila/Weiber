"use client";

import { DraftBar } from "@/components/DraftRecovery";
import { parseSettings } from "@/components/ToolSettings";

import { ArrowLeftRight, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { computeTextDiff } from "@/lib/diffEngine";
import type { ToolComponentProps } from "@/tools/types";

const DRAFT_A = `Weiber keeps file operations completely private.
Documents stay in your browser memory.
Never uploaded to external servers.`;

const DRAFT_B = `Weiber keeps every file operation completely private.
PDFs and photos stay in local browser memory.
Never uploaded to external servers.`;

export default function TextCompare({
  stagedInput,
}: ToolComponentProps) {
  const [leftText, setLeftText] = useState(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text
      : DRAFT_A
  );
  const [rightText, setRightText] = useState(DRAFT_B);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(true);

  const diff = useMemo(
    () =>
      computeTextDiff(leftText, rightText, {
        ignoreCase,
        ignoreWhitespace,
        normalizeJson: false,
      }),
    [leftText, rightText, ignoreCase, ignoreWhitespace]
  );

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <DraftBar scope="text-compare" value={{ leftText, rightText, ignoreCase, ignoreWhitespace }}
        parse={(raw) => parseSettings({ leftText, rightText, ignoreCase, ignoreWhitespace }, {}, raw)}
        apply={(draft) => {
          setLeftText(draft.leftText);
          setRightText(draft.rightText);
          setIgnoreCase(draft.ignoreCase);
          setIgnoreWhitespace(draft.ignoreWhitespace);
        }} />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => {
              setLeftText(DRAFT_A);
              setRightText(DRAFT_B);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Drafts</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const l = leftText;
              setLeftText(rightText);
              setRightText(l);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-medium text-[var(--text-secondary)]"
          >
            <ArrowLeftRight className="size-3.5" />
            <span>Swap</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex cursor-pointer items-center gap-1.5 font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={ignoreWhitespace}
              onChange={(e) => setIgnoreWhitespace(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
            <span>Normalize whitespace</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={ignoreCase}
              onChange={(e) => setIgnoreCase(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
            <span>Ignore case</span>
          </label>
        </div>
      </div>

      <div className="grid gap-4 border-b border-[var(--border-subtle)] p-5 sm:grid-cols-2 sm:p-6">
        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Original Draft</span>
          <textarea
            rows={6}
            value={leftText}
            onChange={(e) => setLeftText(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Revised Draft</span>
          <textarea
            rows={6}
            value={rightText}
            onChange={(e) => setRightText(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </div>

      {/* Clean Unified Comparison */}
      <div className="space-y-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-md bg-[var(--emerald)]/15 px-2.5 py-1 text-[var(--emerald)]">
            +{diff.stats.added} added
          </span>
          <span className="rounded-md bg-[var(--rose)]/15 px-2.5 py-1 text-[var(--rose)]">
            −{diff.stats.removed} removed
          </span>
          <span className="rounded-md bg-[var(--bg-elevated)] px-2.5 py-1 text-[var(--text-muted)]">
            {diff.stats.unchanged} unchanged
          </span>
          {diff.approximate && <span className="text-[var(--amber)]">Approximate alignment for large changes</span>}
        </div>

        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-[family-name:var(--font-mono)] text-xs">
          {diff.lines.map((line, i) => (
            <div
              key={i}
              className={`flex gap-3 px-4 py-1.5 ${
                line.kind === "add"
                  ? "bg-[var(--emerald)]/12 text-[var(--text-primary)]"
                  : line.kind === "remove"
                    ? "bg-[var(--rose)]/12 text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)]"
              }`}
            >
              <span className="w-4 shrink-0 font-bold select-none">
                {line.kind === "add" ? "+" : line.kind === "remove" ? "−" : " "}
              </span>
              <span className="whitespace-pre-wrap">{line.text || " "}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
