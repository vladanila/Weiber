"use client";

import { ArrowLeft, ArrowRight, Search, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "@/components/AppContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import {
  CATEGORIES,
  type CategoryMeta,
  type ToolEntry,
} from "@/data/catalog";

interface CategoryViewProps {
  category: CategoryMeta;
  tools: ToolEntry[];
}

export function CategoryView({ category, tools }: CategoryViewProps) {
  const { prefs, toggleFavorite } = useApp();
  const [sortMode, setSortMode] = useState<"recommended" | "az">("recommended");
  const [filterText, setFilterText] = useState("");
  const [acceptFilter, setAcceptFilter] = useState<string>("all");

  const availableAccepts = useMemo(() => {
    const set = new Set<string>();
    for (const t of tools) {
      for (const a of t.accepts) set.add(a);
    }
    return Array.from(set);
  }, [tools]);

  const filteredTools = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const list = tools.filter((tool) => {
      if (
        acceptFilter !== "all" &&
        !tool.accepts.includes(acceptFilter as ToolEntry["accepts"][number])
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.tagline.toLowerCase().includes(q) ||
        tool.tags.some((tag) => tag.includes(q))
      );
    });
    if (sortMode === "az") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...list].sort(
      (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))
    );
  }, [tools, filterText, acceptFilter, sortMode]);

  return (
    <div className="space-y-8">
      {/* Breadcrumb + Header */}
      <div className="space-y-4">
        <StudioLink
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="size-3.5" />
          Back to Studio Cover
        </StudioLink>

        <div className="studio-card flex flex-col gap-5 rounded-3xl p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <div
              className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
              style={{ color: category.accentVar }}
            >
              <CategoryIcon categoryId={category.id} className="size-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-medium text-[var(--text-muted)]">
                  {category.group}
                </span>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold text-[var(--accent)]">
                  {tools.length} {tools.length === 1 ? "tool" : "tools"}
                </span>
              </div>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                {category.name}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
                {category.description}
              </p>
            </div>
          </div>

          <div className="shrink-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs">
            <p className="text-[var(--text-muted)]">Primary Runtime</p>
            <p className="mt-0.5 font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
              {category.badgeText} · In-Browser
            </p>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAcceptFilter("all")}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
              acceptFilter === "all"
                ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            All inputs
          </button>
          {availableAccepts.map((acc) => (
            <button
              key={acc}
              type="button"
              onClick={() => setAcceptFilter(acc)}
              className={`rounded-full px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs uppercase transition ${
                acceptFilter === acc
                  ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {acc}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter in category…"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSortMode("recommended")}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                sortMode === "recommended"
                  ? "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              Featured
            </button>
            <button
              type="button"
              onClick={() => setSortMode("az")}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                sortMode === "az"
                  ? "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              A–Z
            </button>
          </div>
        </div>
      </div>

      {/* Tool Grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        {filteredTools.map((tool) => {
          const isFav = prefs.favorites.includes(tool.slug);
          return (
            <div
              key={tool.slug}
              className="studio-card group flex flex-col justify-between rounded-2xl p-5 transition hover:border-[var(--border-strong)]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <StudioLink href={`/tools/${tool.slug}/`} className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                        {tool.name}
                      </h2>
                      <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--text-muted)]">
                        {category.badgeText}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      {tool.description}
                    </p>
                  </StudioLink>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(tool.slug)}
                    aria-label={isFav ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
                    aria-pressed={isFav}
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:border-[var(--border-strong)]"
                  >
                    <Star
                      className={`size-4 ${
                        isFav
                          ? "fill-[var(--amber)] text-[var(--amber)]"
                          : "text-[var(--text-muted)]"
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {tool.capabilities.map((ctrl) => (
                    <span
                      key={ctrl}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]"
                    >
                      {ctrl}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5 text-xs">
                <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                  Engine: {tool.engineTarget}
                </span>
                <StudioLink
                  href={`/tools/${tool.slug}/`}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                >
                  Open tool
                  <ArrowRight className="size-3.5" />
                </StudioLink>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sibling Categories */}
      <div className="border-t border-[var(--border-subtle)] pt-6">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Other Capability Tracks
        </p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.filter((c) => c.id !== category.id).map((c) => (
            <StudioLink
              key={c.id}
              href={`/categories/${c.id}/`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
            >
              <CategoryIcon categoryId={c.id} className="size-3.5" />
              <span>{c.name}</span>
            </StudioLink>
          ))}
        </div>
      </div>
    </div>
  );
}
