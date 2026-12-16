"use client";

import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Copy,
  Cpu,
  Maximize2,
  Minimize2,
  Star,
} from "lucide-react";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/AppContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import type { CategoryMeta, ToolEntry } from "@/data/catalog";
import { copyToClipboard } from "@/lib/browser";
import { TOOL_REGISTRY } from "@/tools/registry";

interface ToolWorkbenchProps {
  tool: ToolEntry;
  category: CategoryMeta;
  relatedTools: ToolEntry[];
}

export function ToolWorkbench({
  tool,
  category,
  relatedTools,
}: ToolWorkbenchProps) {
  const {
    prefs,
    toggleFavorite,
    recordToolVisit,
    stagedInput,
    recordRecentFile,
    clearStagedInput,
    notify,
  } = useApp();

  // Each routed workbench mounts once. Claim only its own input and release
  // the global reference before another route can see the same file.
  const [incoming, setIncoming] = useState(() =>
    stagedInput?.targetSlug === tool.slug ? stagedInput : null
  );
  const clearIncoming = useCallback(() => setIncoming(null), []);
  const [readFailed, setReadFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const textFile = incoming?.mode === "file" && [
    "json-formatter", "json-to-ts", "yaml-json", "json-flatten", "jsonpath-tester", "word-counter",
    "text-transform", "text-replace", "text-compare", "svg-optimizer", "svg-to-png",
  ].includes(tool.slug) ? incoming.file : undefined;

  useEffect(() => {
    if (!incoming) return;
    clearStagedInput(incoming.id);
    if (!textFile) return;
    let active = true;
    void textFile.text().then((text) => {
      if (active) setIncoming({ ...incoming, mode: "text", text, file: undefined });
    }).catch(() => {
      if (active) setReadFailed(true);
    });
    return () => { active = false; };
  }, [clearStagedInput, incoming, textFile, retry]);

  const [focusMode, setFocusMode] = useState(false);
  const [relatedOpen, setRelatedOpen] = useState(false);
  const relatedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    recordToolVisit(tool.slug);
  }, [tool.slug, recordToolVisit]);

  useEffect(() => {
    const onPointer = (e: MouseEvent) => {
      if (relatedRef.current && !relatedRef.current.contains(e.target as Node)) {
        setRelatedOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, []);

  useEffect(() => {
    if (!focusMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocusMode(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusMode]);

  const isFav = prefs.favorites.includes(tool.slug);
  const RegisteredTool = TOOL_REGISTRY[tool.slug];

  const handleCopySlug = async () => {
    const ok = await copyToClipboard(tool.slug);
    notify(
      ok ? `Copied "${tool.slug}"` : "Clipboard unavailable",
      ok ? "success" : "warn"
    );
  };

  return (
    <div
      className={
        focusMode
          ? "fixed inset-0 z-40 overflow-y-auto bg-[var(--bg-canvas)] p-4 sm:p-6 space-y-6"
          : "space-y-8"
      }
    >
      {/* Workbench Header Bar */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]"
          >
            <StudioLink href="/" className="hover:text-[var(--text-primary)]">
              Studio
            </StudioLink>
            <ChevronRight className="size-3.5" />
            <StudioLink
              href={`/categories/${category.id}/`}
              className="hover:text-[var(--text-primary)]"
            >
              {category.name}
            </StudioLink>
            <ChevronRight className="size-3.5" />
            <span className="font-medium text-[var(--text-primary)]">
              {tool.name}
            </span>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex size-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              style={{ color: category.accentVar }}
            >
              <CategoryIcon categoryId={category.id} className="size-5" />
            </div>
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {tool.name}
              </h1>
              <p className="text-sm text-[var(--text-secondary)]">
                {tool.description}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFocusMode((prev) => !prev)}
            aria-pressed={focusMode}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {focusMode ? (
              <>
                <Minimize2 className="size-3.5" />
                <span>Exit focus</span>
              </>
            ) : (
              <>
                <Maximize2 className="size-3.5" />
                <span>Expand</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopySlug}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Copy className="size-3.5" />
            <span>{tool.slug}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleFavorite(tool.slug)}
            aria-pressed={isFav}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              isFav
                ? "border-[var(--amber)] bg-[var(--amber-soft)] text-[var(--amber)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
            }`}
          >
            <Star
              className={`size-3.5 ${isFav ? "fill-[var(--amber)]" : ""}`}
            />
            <span>{isFav ? "Pinned" : "Pin tool"}</span>
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--text-secondary)]">
            <Cpu className="size-3.5 text-[var(--accent)]" />
            {tool.engineTarget}
          </span>

          {relatedTools.length > 0 && (
            <div className="relative" ref={relatedRef}>
              <button
                type="button"
                onClick={() => setRelatedOpen((prev) => !prev)}
                aria-expanded={relatedOpen}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <span>Related</span>
                <ChevronDown
                  className={`size-3.5 transition-transform ${
                    relatedOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {relatedOpen && (
                <div className="glass-floating anim-spotlight absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl p-3">
                  <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    You may also need
                  </p>
                  <div className="space-y-1">
                    {relatedTools.map((rel) => (
                      <StudioLink
                        key={rel.slug}
                        href={`/tools/${rel.slug}/`}
                        onClick={() => setRelatedOpen(false)}
                        className="block rounded-xl px-2.5 py-2 transition hover:bg-[var(--bg-elevated)]"
                      >
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {rel.name}
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-muted)]">
                          {rel.tagline}
                        </p>
                      </StudioLink>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {textFile ? (
        <div className="studio-card rounded-2xl p-6 text-sm" role="status">
          {readFailed ? (
            <>Could not read {textFile.name}.{" "}
              <button className="font-semibold underline" onClick={() => {
                setReadFailed(false);
                setRetry((value) => value + 1);
              }}>Try again</button>
            </>
          ) : `Reading ${textFile.name}…`}
        </div>
      ) : RegisteredTool ? (
        <Suspense
          fallback={
            <div className="studio-card flex min-h-[320px] items-center justify-center rounded-3xl p-8 text-sm text-[var(--text-muted)]">
              Loading {tool.name} module…
            </div>
          }
        >
          <RegisteredTool
            tool={tool}
            category={category}
            stagedInput={incoming}
            onClearStagedInput={clearIncoming}
            onRecordFile={recordRecentFile}
            notify={notify}
          />
        </Suspense>
      ) : (
        <div className="studio-card rounded-3xl p-8 text-center text-sm text-[var(--text-muted)]">
          Workbench module &ldquo;{tool.slug}&rdquo; is unavailable in this build.
        </div>
      )}

      {/* Persistent In-Tool Status Bar + Also Useful For Strip */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)]">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: "var(--local-dot)" }}
            />
            Ready · {tool.engineTarget}
          </span>
          <span className="text-[var(--text-muted)]">
            Runs in this browser · nothing uploaded
          </span>
        </div>

        {tool.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <span className="font-semibold">Also useful for:</span>
            {tool.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px]"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Related Tools */}
      {relatedTools.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
            More in {category.name}
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {relatedTools.map((rel) => (
              <StudioLink
                key={rel.slug}
                href={`/tools/${rel.slug}/`}
                className="studio-card group flex items-center justify-between gap-3 rounded-2xl p-4 transition hover:border-[var(--border-strong)]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                    {rel.name}
                  </p>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {rel.tagline}
                  </p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent)]" />
              </StudioLink>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
