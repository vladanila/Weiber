"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Copy, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import {
  generateCharacterPassword,
  generateDicewarePassphrase,
} from "@/lib/securityTools";
import type { ToolComponentProps } from "@/tools/types";

export default function PasswordGenerator({ notify }: ToolComponentProps) {
  const [mode, setMode] = useState<"chars" | "words">("chars");
  const [length, setLength] = useState(18);
  const [uppercase, setUppercase] = useState(true);
  const [lowercase, setLowercase] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(true);

  const [wordCount, setWordCount] = useState(5);
  const [separator, setSeparator] = useState("-");
  const [capitalize, setCapitalize] = useState(true);
  const [appendDigit, setAppendDigit] = useState(true);

  const [results, setResults] = useState<string[]>([]);
  const [entropyBits, setEntropyBits] = useState(0);

  const regenerate = useCallback(() => {
    const batch: string[] = [];
    let bits = 0;
    for (let i = 0; i < 5; i++) {
      if (mode === "chars") {
        const res = generateCharacterPassword({
          length,
          uppercase,
          lowercase,
          numbers,
          symbols,
          excludeAmbiguous,
        });
        batch.push(res.password);
        bits = res.entropyBits;
      } else {
        const res = generateDicewarePassphrase({
          wordCount,
          separator,
          capitalize,
          appendDigit,
        });
        batch.push(res.passphrase);
        bits = res.entropyBits;
      }
    }
    setResults(batch);
    setEntropyBits(bits);
  }, [
    mode,
    length,
    uppercase,
    lowercase,
    numbers,
    symbols,
    excludeAmbiguous,
    wordCount,
    separator,
    capitalize,
    appendDigit,
  ]);

  useEffect(() => {
    const t = window.setTimeout(regenerate, 0);
    return () => window.clearTimeout(t);
  }, [regenerate]);

  const strengthLabel =
    entropyBits >= 100
      ? "Very Strong"
      : entropyBits >= 72
        ? "Strong"
        : entropyBits >= 50
          ? "Moderate"
          : "Basic";

  const primary = results[0] ?? "";

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={regenerate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <RefreshCw className="size-3.5 text-[var(--accent)]" />
            <span>Regenerate</span>
          </button>
          <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--accent)]">
            {entropyBits} bits · {strengthLabel}
          </span>
        </div>

        <button
          type="button"
          disabled={!primary}
          onClick={() => {
            void copyToClipboard(primary).then((ok) =>
              notify(ok ? "Copied password" : "Clipboard unavailable", ok ? "success" : "warn")
            );
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Copy className="size-3.5" />
          <span>Copy Primary</span>
        </button>
      </div>

      <WorkspaceSplit initial={310}>
        <div className="space-y-4 border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r">
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Primary Generated Secret
            </p>
            <p className="mt-2 break-all font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--text-primary)] sm:text-xl">
              {primary || "Generating locally…"}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              Additional Candidates
            </p>
            {results.slice(1).map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-4 py-2.5"
              >
                <span className="truncate font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]">
                  {item}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void copyToClipboard(item).then((ok) =>
                      notify(ok ? "Copied candidate" : "Clipboard unavailable", ok ? "success" : "warn")
                    );
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <Copy className="size-3" />
                  Copy
                </button>
              </div>
            ))}
          </div>
        </div>

        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {(
              [
                { id: "chars", label: "Characters" },
                { id: "words", label: "Passphrase" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`rounded-lg py-1.5 font-semibold transition ${
                  mode === tab.id
                    ? "bg-[var(--ink-pill-bg)] text-[var(--ink-pill-fg)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {mode === "chars" ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Length</span>
                  <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                    {length}
                  </span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={64}
                  value={length}
                  onChange={(e) => setLength(Number(e.target.value))}
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              {(
                [
                  { label: "Uppercase (A–Z)", val: uppercase, set: setUppercase },
                  { label: "Lowercase (a–z)", val: lowercase, set: setLowercase },
                  { label: "Numbers (0–9)", val: numbers, set: setNumbers },
                  { label: "Symbols (!@#$...)", val: symbols, set: setSymbols },
                  {
                    label: "Avoid Ambiguous (0/O/l/1)",
                    val: excludeAmbiguous,
                    set: setExcludeAmbiguous,
                  },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.label}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2"
                >
                  <span className="font-medium text-[var(--text-primary)]">{opt.label}</span>
                  <input
                    type="checkbox"
                    checked={opt.val}
                    onChange={(e) => opt.set(e.target.checked)}
                    className="size-4 accent-[var(--accent)]"
                  />
                </label>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Words</span>
                  <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                    {wordCount}
                  </span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={10}
                  value={wordCount}
                  onChange={(e) => setWordCount(Number(e.target.value))}
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              <div className="space-y-1">
                <span className="block font-semibold text-[var(--text-primary)]">Separator</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {["-", "_", ".", " "].map((sep) => (
                    <button
                      key={sep}
                      type="button"
                      onClick={() => setSeparator(sep)}
                      className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] font-bold ${
                        separator === sep
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {sep === " " ? "Space" : sep}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                <span className="font-medium text-[var(--text-primary)]">Capitalize Words</span>
                <input
                  type="checkbox"
                  checked={capitalize}
                  onChange={(e) => setCapitalize(e.target.checked)}
                  className="size-4 accent-[var(--accent)]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                <span className="font-medium text-[var(--text-primary)]">Append 2-Digit Number</span>
                <input
                  type="checkbox"
                  checked={appendDigit}
                  onChange={(e) => setAppendDigit(e.target.checked)}
                  className="size-4 accent-[var(--accent)]"
                />
              </label>
            </div>
          )}
        </aside>
      </WorkspaceSplit>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          crypto.getRandomValues · CSPRNG
        </span>
        <span className="text-[var(--text-muted)]">Generated in memory · 0 bytes transmitted</span>
      </div>
    </div>
  );
}
