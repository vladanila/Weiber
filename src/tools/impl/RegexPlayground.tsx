"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { AlertCircle, Copy, Sparkles } from "lucide-react";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { copyToClipboard, useWorkerTask } from "@/lib/browser";
import type {
  RegexWorkerError,
  RegexWorkerRequest,
  RegexWorkerResponse,
} from "@/workers/regex.worker";
import type { ToolComponentProps } from "@/tools/types";

const REGEX_PRESETS = [
  {
    name: "Email",
    pattern: "([\\w.+-]+)@([\\w-]+\\.[\\w.-]+)",
    flags: "gi",
  },
  {
    name: "URL",
    pattern: "https?:\\/\\/[\\w.-]+(?:\\/[\\w./?%&=-]*)?",
    flags: "gi",
  },
  {
    name: "ISO Date",
    pattern: "(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})",
    flags: "g",
  },
  {
    name: "Hex Color",
    pattern: "#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\\b",
    flags: "g",
  },
];

const SAMPLE_TEXT = `Contact support@weiber.studio or admin@example.org for local builds.
Release schedule: 2026-12-07 and 2027-01-15.
Docs: https://weiber.studio/privacy/ · Accent: #2dd4bf`;

const FLAG_OPTIONS = [
  { id: "g", label: "g", desc: "Global" },
  { id: "i", label: "i", desc: "Case-insensitive" },
  { id: "m", label: "m", desc: "Multiline" },
  { id: "s", label: "s", desc: "DotAll" },
  { id: "u", label: "u", desc: "Unicode" },
] as const;

export default function RegexPlayground({
  stagedInput,
  notify,
}: ToolComponentProps) {
  const [pattern, setPattern] = useState(REGEX_PRESETS[0].pattern);
  const [flags, setFlags] = useState<string[]>(["g", "i"]);
  const [text, setText] = useState<string>(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text
      : SAMPLE_TEXT
  );
  const [replacement, setReplacement] = useState("$1 [at] $2");
  const [activeTab, setActiveTab] = useState<"matches" | "replace">("matches");
  const [timedOut, setTimedOut] = useState(false);

  const createRegexWorker = useCallback(
    () =>
      new Worker(new URL("../../workers/regex.worker.ts", import.meta.url)),
    []
  );
  const { status, result, durationMs, run, cancel } = useWorkerTask<
    RegexWorkerRequest,
    RegexWorkerResponse | RegexWorkerError
  >(createRegexWorker);

  useEffect(() => {
    if (stagedInput?.mode !== "file" || !stagedInput.file) return;
    let active = true;
    void stagedInput.file.text().then((content) => {
      if (active) setText(content);
    });
    return () => {
      active = false;
    };
  }, [stagedInput]);

  useEffect(() => {
    const flagStr = flags.join("");
    let guardTimer: number | null = null;
    const debounce = window.setTimeout(() => {
      setTimedOut(false);
      guardTimer = window.setTimeout(() => {
        cancel();
        setTimedOut(true);
      }, 1500);
      void run({ pattern, flags: flagStr, text, replacement })
        .finally(() => {
          if (guardTimer !== null) window.clearTimeout(guardTimer);
        })
        .catch(() => {});
    }, 80);

    return () => {
      window.clearTimeout(debounce);
      if (guardTimer !== null) window.clearTimeout(guardTimer);
      cancel();
    };
  }, [pattern, flags, text, replacement, run, cancel]);

  const toggleFlag = (f: string) => {
    setFlags((prev) =>
      prev.includes(f) ? prev.filter((item) => item !== f) : [...prev, f]
    );
  };

  const highlightedSegments = useMemo(() => {
    if (!result || !result.ok || result.matches.length === 0) {
      return [{ text, matched: false, idx: -1 }];
    }
    const segs: Array<{ text: string; matched: boolean; idx: number }> = [];
    let cursor = 0;
    result.matches.forEach((m, i) => {
      if (m.index > cursor) {
        segs.push({ text: text.slice(cursor, m.index), matched: false, idx: -1 });
      }
      if (m.end >= m.index) {
        segs.push({ text: text.slice(m.index, m.end), matched: true, idx: i });
        cursor = Math.max(cursor, m.end);
      }
    });
    if (cursor < text.length) {
      segs.push({ text: text.slice(cursor), matched: false, idx: -1 });
    }
    return segs;
  }, [result, text]);

  const handleCopyReplaced = async () => {
    if (!result || !result.ok) return;
    const ok = await copyToClipboard(result.replacedText);
    notify(ok ? "Copied replaced text" : "Copy failed", ok ? "success" : "warn");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      {/* Pattern & Flags Bar */}
      <div className="space-y-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex flex-1 items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5">
            <span className="font-[family-name:var(--font-mono)] text-sm text-[var(--text-muted)]">
              /
            </span>
            <input
              aria-label="Regular expression pattern"
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="Enter regular expression…"
              className="w-full bg-transparent font-[family-name:var(--font-mono)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <span className="font-[family-name:var(--font-mono)] text-sm text-[var(--text-muted)]">
              /{flags.join("")}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FLAG_OPTIONS.map((f) => {
              const active = flags.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  title={f.desc}
                  aria-pressed={active}
                  onClick={() => toggleFlag(f.id)}
                  className={`rounded-xl border px-3 py-2 font-[family-name:var(--font-mono)] text-xs font-bold transition ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[var(--text-muted)]">Presets:</span>
          {REGEX_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => {
                setPattern(preset.pattern);
                setFlags(preset.flags.split(""));
                notify(`Applied ${preset.name} pattern`, "info");
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Sparkles className="size-3 text-[var(--amber)]" />
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Workspace */}
      <WorkspaceSplit initial={340}>
        {/* Left: Test String + Highlight Preview / Replace */}
        <div className="space-y-4 border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r">
          <div className="space-y-2">
            <label
              htmlFor="regex-test-input"
              className="block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Test String
            </label>
            <textarea
              id="regex-test-input"
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div
              role="tablist"
              className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "matches"}
                onClick={() => setActiveTab("matches")}
                className={`rounded-lg px-3 py-1 font-semibold transition ${
                  activeTab === "matches"
                    ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                Highlighted Matches
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "replace"}
                onClick={() => setActiveTab("replace")}
                className={`rounded-lg px-3 py-1 font-semibold transition ${
                  activeTab === "replace"
                    ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                Replace Output
              </button>
            </div>

            {activeTab === "replace" && (
              <button
                type="button"
                onClick={() => void handleCopyReplaced()}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <Copy className="size-3 text-[var(--accent)]" />
                Copy
              </button>
            )}
          </div>

          {activeTab === "matches" ? (
            <div className="min-h-[140px] whitespace-pre-wrap break-words rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)]">
              {highlightedSegments.map((seg, i) => (
                <Fragment key={i}>
                  {seg.matched ? (
                    <mark className="rounded bg-[var(--accent-soft)] px-0.5 text-[var(--accent)] ring-1 ring-[var(--accent)]/40">
                      {seg.text || "∅"}
                    </mark>
                  ) : (
                    seg.text
                  )}
                </Fragment>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                aria-label="Replacement pattern"
                value={replacement}
                onChange={(e) => setReplacement(e.target.value)}
                placeholder="Replacement template (e.g. $1, $<group>)"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <pre className="min-h-[120px] whitespace-pre-wrap break-words rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)]">
                {result?.ok ? result.replacedText : ""}
              </pre>
            </div>
          )}
        </div>

        {/* Right: Match & Capture Group Inspector */}
        <aside className="max-h-[460px] overflow-y-auto bg-[var(--bg-elevated)]/40 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Matches ({result?.ok ? result.totalCount : 0})
            </h2>
          </div>

          {timedOut ? (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[var(--amber)]/40 bg-[var(--amber-soft)] p-3.5 text-xs text-[var(--amber)]">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>
                Aborted after 1.5s to prevent catastrophic backtracking.
              </span>
            </div>
          ) : result && !result.ok ? (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3.5 text-xs text-[var(--rose)]">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{result.error}</span>
            </div>
          ) : !result || result.matches.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--text-muted)]">
              No matches found for the current pattern and flags.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {result.matches.map((m, idx) => (
                <div
                  key={`${m.index}-${idx}`}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs"
                >
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span className="font-semibold text-[var(--accent)]">
                      Match #{idx + 1}
                    </span>
                    <span className="font-[family-name:var(--font-mono)]">
                      {m.index}..{m.end}
                    </span>
                  </div>
                  <p className="mt-1 break-all font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
                    {JSON.stringify(m.match)}
                  </p>
                  {m.captures.length > 0 && (
                    <div className="mt-2 space-y-1 border-t border-[var(--border-subtle)] pt-2">
                      {m.captures.map((cap, gIdx) => (
                        <div
                          key={gIdx}
                          className="flex justify-between gap-2 font-[family-name:var(--font-mono)] text-[11px]"
                        >
                          <span className="text-[var(--text-muted)]">
                            ${gIdx + 1}
                          </span>
                          <span className="truncate text-[var(--text-secondary)]">
                            {cap}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {m.namedGroups && (
                    <div className="mt-2 space-y-1 border-t border-[var(--border-subtle)] pt-2">
                      {Object.entries(m.namedGroups).map(([gk, gv]) => (
                        <div
                          key={gk}
                          className="flex justify-between gap-2 font-[family-name:var(--font-mono)] text-[11px]"
                        >
                          <span className="text-[var(--amber)]">{gk}</span>
                          <span className="truncate text-[var(--text-secondary)]">
                            {gv}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </WorkspaceSplit>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span
          className={`font-medium ${
            timedOut || (result && !result.ok)
              ? "text-[var(--rose)]"
              : "text-[var(--accent)]"
          }`}
        >
          {timedOut
            ? "Timeout guard triggered (1,500 ms)"
            : result && !result.ok
              ? result.error
              : status === "running"
                ? "Evaluating in Web Worker…"
                : `${result?.ok ? result.totalCount : 0} matches · ${durationMs ?? 0} ms`}
        </span>
        <span className="text-[var(--text-muted)]">
          Timeout-guarded Web Worker · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
