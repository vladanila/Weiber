"use client";

import {
  ArrowRight,
  ClipboardPaste,
  FileUp,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/components/AppContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import {
  classifyFileInput,
  classifyTextInput,
  getCategoryById,
  type ClassificationResult,
} from "@/data/catalog";

const SAMPLE_INPUTS = [
  {
    label: "Sample JSON",
    value: JSON.stringify(
      { studio: "Weiber", mode: "browser", localOnly: true, engines: ["Worker", "Canvas"] },
      null,
      2
    ),
  },
  {
    label: "Sample SVG",
    value: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#2dd4bf"/></svg>`,
  },
  {
    label: "Sample CSV",
    value: "tool,category,engine\nPhoto Studio,images,OffscreenCanvas\nJSON Lab,data,Web Worker",
  },
  {
    label: "Sample Markdown",
    value: "# Weiber Studio\n\n- Zero server uploads\n- 100% browser local",
  },
];

export function UniversalSpotlightDrop() {
  const { stageFileInput, stageTextInput, clearStagedInput, notify } = useApp();
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [manualTextOpen, setManualTextOpen] = useState(false);
  const [manualText, setManualText] = useState("");
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const pendingText = useRef<{ text: string; label: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onGlobalPaste = (e: ClipboardEvent) => {
      const active = document.activeElement;
      if (
        active &&
        (active.tagName === "INPUT" || active.tagName === "TEXTAREA")
      ) {
        return;
      }
      const files = e.clipboardData?.files;
      if (files && files.length > 0) {
        e.preventDefault();
        const file = files[0];
        setPendingFile(file);

        setResult(classifyFileInput(file));
        setManualTextOpen(false);
        notify(`Classified ${file.name} locally`, "success");
        return;
      }
      const text = e.clipboardData?.getData("text/plain");
      if (text && text.trim().length > 0) {
        e.preventDefault();
        setPendingFile(null);
        pendingText.current = { text, label: "Clipboard snippet" };
        setResult(classifyTextInput(text));
        setManualTextOpen(false);
        notify("Classified pasted snippet locally", "success");
      }
    };
    window.addEventListener("paste", onGlobalPaste);
    return () => window.removeEventListener("paste", onGlobalPaste);
  }, [notify]);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setPasteNotice(null);
    setManualTextOpen(false);
    setPendingFile(file);

    setResult(classifyFileInput(file));
    notify(`Classified ${file.name} locally`, "success");
  };

  const handleClipboardButton = async () => {
    setPasteNotice(null);
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim().length > 0) {
          setPendingFile(null);
          pendingText.current = { text, label: "Clipboard snippet" };
          setResult(classifyTextInput(text));
          setManualTextOpen(false);
          notify("Classified clipboard text locally", "success");
          return;
        }
      }
      setManualTextOpen(true);
      setPasteNotice("Clipboard was empty or restricted — paste directly below.");
    } catch {
      setManualTextOpen(true);
      setPasteNotice("Clipboard access blocked — paste directly in the local box.");
    }
  };

  const handleManualSubmit = () => {
    if (!manualText.trim()) return;
    setPendingFile(null);
    pendingText.current = { text: manualText, label: "Manual snippet" };
    setResult(classifyTextInput(manualText));
    setManualTextOpen(false);
    setPasteNotice(null);
    notify("Snippet staged for tool handoff", "success");
  };

  const handleSample = (sample: (typeof SAMPLE_INPUTS)[number]) => {
    setPendingFile(null);
    pendingText.current = { text: sample.value, label: sample.label };
    setResult(classifyTextInput(sample.value));
    notify(`Loaded ${sample.label} into handoff buffer`, "info");
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`studio-card relative overflow-hidden rounded-2xl transition-all ${
        isDragging
          ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/40"
          : "border-[var(--border-strong)]"
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        aria-label="Choose a local file to classify"
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {!result ? (
        <div className="px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)]">
                <Sparkles className="size-3.5 text-[var(--accent)]" />
                <span>Quick File Drop</span>
              </span>
              <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
                Drop a file or{" "}
                <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium text-[var(--text-primary)]">
                  Ctrl V
                </kbd>{" "}
                to classify locally.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="hidden items-center gap-1 lg:flex">
                <span className="mr-1 text-[11px] text-[var(--text-muted)]">Try:</span>
                {SAMPLE_INPUTS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => handleSample(sample)}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {sample.label.replace("Sample ", "")}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleClipboardButton}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]"
              >
                <ClipboardPaste className="size-3.5 text-[var(--amber)]" />
                <span>Paste</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] shadow-2xs transition hover:bg-[var(--accent-hover)]"
              >
                <FileUp className="size-3.5" />
                <span>Choose file</span>
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2.5 lg:hidden">
            <span className="mr-1 text-[11px] text-[var(--text-muted)]">Try sample:</span>
            {SAMPLE_INPUTS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => handleSample(sample)}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {sample.label.replace("Sample ", "")}
              </button>
            ))}
          </div>

          {manualTextOpen && (
            <div className="mt-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              {pasteNotice && (
                <p className="mb-2 text-xs text-[var(--amber)]">{pasteNotice}</p>
              )}
              <textarea
                rows={3}
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder="Paste JSON, CSV, SVG, Markdown, hex color, or plain text here..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <div className="mt-2.5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setManualTextOpen(false)}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleManualSubmit}
                  className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  Classify locally
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-6 p-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] sm:p-8">
          {/* Left: Classification Readout */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">
                  <ShieldCheck className="size-3.5" />
                  {result.label}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setManualText("");
                    setPendingFile(null);
                    pendingText.current = null;
                    clearStagedInput();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="size-3" />
                  Reset
                </button>
              </div>
              <p className="mt-3 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]">
                {result.summary}
              </p>
              <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-secondary)] break-all">
                {result.preview}
              </div>
            </div>
            <p className="mt-4 text-[11px] text-[var(--text-muted)]">
              Ready for tool handoff · 0 bytes transmitted
            </p>
          </div>

          {/* Right: Ranked Tool Shell Suggestions */}
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Open with Workbench ({result.matchedTools.length})
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {result.matchedTools.map((tool, idx) => {
                const cat = getCategoryById(tool.categoryId);
                return (
                  <StudioLink
                    key={tool.slug}
                    href={`/tools/${tool.slug}/`}
                    onClick={() => {
                      if (pendingFile) {
                        stageFileInput(pendingFile, tool.slug);
                      } else if (pendingText.current) {
                        stageTextInput(pendingText.current.text, tool.slug, pendingText.current.label);
                      }
                    }}
                    className={`group flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                      idx === 0
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                        style={{ color: cat?.accentVar ?? "var(--accent)" }}
                      >
                        <CategoryIcon categoryId={tool.categoryId} className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {tool.name}
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-muted)]">
                          {tool.engineTarget}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]" />
                  </StudioLink>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
