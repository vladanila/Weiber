"use client";

import { DraftBar } from "@/components/DraftRecovery";
import { parseSettings } from "@/components/ToolSettings";

import { Copy, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

const SAMPLE_DRAFT = `Weiber Studio keeps files strictly local.
Upload nothing: Weiber Studio processes everything inside your browser tab.`;

export default function TextReplace({
  stagedInput,
  notify,
}: ToolComponentProps) {
  const [sourceText, setSourceText] = useState(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text
      : SAMPLE_DRAFT
  );
  const [findQuery, setFindQuery] = useState("Weiber Studio");
  const [replaceValue, setReplaceValue] = useState("Weiber App");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [useRegex, setUseRegex] = useState(false);

  const computed = useMemo(() => {
    if (!findQuery) {
      return { output: sourceText, matchCount: 0, error: null as string | null };
    }
    try {
      const escaped = useRegex
        ? findQuery
        : findQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = wholeWord ? `\\b${escaped}\\b` : escaped;
      const flags = caseSensitive ? "g" : "gi";
      const rx = new RegExp(pattern, flags);
      const matches = sourceText.match(rx);
      const output = sourceText.replace(rx, replaceValue);
      return {
        output,
        matchCount: matches ? matches.length : 0,
        error: null,
      };
    } catch (err) {
      return {
        output: sourceText,
        matchCount: 0,
        error: err instanceof Error ? err.message : "Invalid pattern",
      };
    }
  }, [sourceText, findQuery, replaceValue, caseSensitive, wholeWord, useRegex]);

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <DraftBar scope="text-replace" value={{ sourceText, findQuery, replaceValue, caseSensitive, wholeWord, useRegex }}
        parse={(raw) => parseSettings({ sourceText, findQuery, replaceValue, caseSensitive, wholeWord, useRegex }, {}, raw)}
        apply={(draft) => {
          setSourceText(draft.sourceText);
          setFindQuery(draft.findQuery);
          setReplaceValue(draft.replaceValue);
          setCaseSensitive(draft.caseSensitive);
          setWholeWord(draft.wholeWord);
          setUseRegex(draft.useRegex);
        }} />
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSourceText(SAMPLE_DRAFT)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Text</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceText("");
              setFindQuery("");
              setReplaceValue("");
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
          >
            <Trash2 className="size-3.5" />
            <span>Clear</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            void copyToClipboard(computed.output).then((ok) =>
              notify(ok ? "Copied replaced text" : "Clipboard unavailable", ok ? "success" : "warn")
            );
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy Result</span>
        </button>
      </div>

      {/* Rules Bar */}
      <div className="grid gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 p-4 sm:grid-cols-2 sm:px-6">
        <div className="space-y-1">
          <label htmlFor="tr-find" className="block text-xs font-semibold text-[var(--text-primary)]">
            Find ({computed.matchCount} matches)
          </label>
          <input
            id="tr-find"
            type="text"
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            placeholder="Text or regex…"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="tr-replace" className="block text-xs font-semibold text-[var(--text-primary)]">
            Replace With
          </label>
          <input
            id="tr-replace"
            type="text"
            value={replaceValue}
            onChange={(e) => setReplaceValue(e.target.value)}
            placeholder="Replacement string…"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs sm:col-span-2">
          {[
            { label: "Case sensitive", val: caseSensitive, set: setCaseSensitive },
            { label: "Whole word", val: wholeWord, set: setWholeWord },
            { label: "Regex", val: useRegex, set: setUseRegex },
          ].map((opt) => (
            <label key={opt.label} className="flex cursor-pointer items-center gap-2 font-medium text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={opt.val}
                onChange={(e) => opt.set(e.target.checked)}
                className="size-4 accent-[var(--accent)]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
          {computed.error && (
            <span className="font-[family-name:var(--font-mono)] text-[var(--rose)]">
              {computed.error}
            </span>
          )}
        </div>
      </div>

      {/* Input vs Output */}
      <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Source Input</span>
          <textarea
            rows={10}
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Live Replaced Preview</span>
          <textarea
            readOnly
            rows={10}
            value={computed.output}
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4 text-xs leading-relaxed text-[var(--text-primary)]"
          />
        </div>
      </div>
    </div>
  );
}
