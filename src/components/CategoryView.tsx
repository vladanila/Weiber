"use client";

import { ArrowLeft, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "@/components/AppContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import {
  CompactToolCard,
  FeaturedToolCard,
  SectionHeader,
} from "@/components/StudioCards";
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

  const featuredTools = useMemo(
    () => tools.filter((t) => t.featured),
    [tools]
  );

  const isFiltering =
    filterText.trim().length > 0 || acceptFilter !== "all";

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
        tool.description.toLowerCase().includes(q) ||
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

  const featuredGridClass =
    featuredTools.length >= 3
      ? "grid gap-5 md:grid-cols-2 lg:grid-cols-3"
      : featuredTools.length === 2
        ? "grid gap-5 md:grid-cols-2"
        : "grid gap-5 grid-cols-1";

  const showAllToolsSection = tools.length >= 2 || isFiltering;

  return (
    <div className="space-y-9">
      {/* Breadcrumb + Sibling Category Switcher + Tinted Category Hero Banner */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <StudioLink
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="size-3.5" />
            Back to Studio Cover
          </StudioLink>

          <nav
            aria-label="Switch category"
            className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto py-0.5"
          >
            {CATEGORIES.map((cat) => {
              const current = cat.id === category.id;
              return (
                <StudioLink
                  key={cat.id}
                  href={`/categories/${cat.id}/`}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    current
                      ? "border-[var(--border-strong)] bg-[var(--ink-pill-bg)] text-[var(--ink-pill-fg)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {cat.shortLabel}
                </StudioLink>
              );
            })}
          </nav>
        </div>

        <div
          className={`cat-tone-${category.id} relative overflow-hidden rounded-3xl border border-[var(--cat-border)] bg-[var(--cat-bg)] px-6 py-7 sm:px-10 sm:py-9`}
        >
          {/* Oversized faint category logo watermark */}
          <div
            className="pointer-events-none absolute -bottom-6 -right-4 sm:-bottom-8 sm:right-8"
            style={{ color: "var(--cat-watermark)" }}
            aria-hidden="true"
          >
            <CategoryIcon
              categoryId={category.id}
              className="size-44 sm:size-56"
              strokeWidth={1.6}
            />
          </div>

          <div className="relative z-10 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold text-[var(--text-secondary)]">
                {category.indexLabel}
              </span>
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Category
              </span>
            </div>

            <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              {category.name}
            </h1>

            <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {category.description}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span
                className="inline-flex items-center rounded-lg px-3 py-1 font-[family-name:var(--font-mono)] text-xs font-bold"
                style={{
                  backgroundColor: "var(--ink-pill-bg)",
                  color: "var(--ink-pill-fg)",
                }}
              >
                {tools.length} {tools.length === 1 ? "tool" : "tools"}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: "var(--local-dot)" }}
                />
                Everything runs locally
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Featured Section */}
      {!isFiltering && featuredTools.length > 0 && (
        <section aria-labelledby="cat-featured-heading" className="space-y-4">
          <SectionHeader id="cat-featured-heading" title="Featured" />
          <div className={featuredGridClass}>
            {featuredTools.map((tool) => (
              <FeaturedToolCard
                key={tool.slug}
                tool={tool}
                category={category}
                isFavorite={prefs.favorites.includes(tool.slug)}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        </section>
      )}

      {/* All Tools Compact Grid */}
      {showAllToolsSection && (
        <section aria-labelledby="cat-all-heading" className="space-y-4">
          <SectionHeader
            id="cat-all-heading"
            title={isFiltering ? "Matching tools" : "All tools"}
            rightSlot={
              <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
                {filteredTools.length} shown
              </span>
            }
          />

          {/* Compact Filter & Sort Strip */}
          {tools.length >= 2 && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {availableAccepts.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setAcceptFilter("all")}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        acceptFilter === "all"
                          ? "bg-[var(--ink-pill-bg)] text-[var(--ink-pill-fg)]"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      All inputs
                    </button>
                    {availableAccepts.map((acc) => {
                      const matchCount = tools.filter((t) =>
                        t.accepts.includes(acc as ToolEntry["accepts"][number])
                      ).length;
                      return (
                        <button
                          key={acc}
                          type="button"
                          onClick={() => setAcceptFilter(acc)}
                          className={`rounded-full px-3 py-1 font-[family-name:var(--font-mono)] text-xs uppercase transition ${
                            acceptFilter === acc
                              ? "bg-[var(--ink-pill-bg)] text-[var(--ink-pill-fg)]"
                              : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {acc} ({matchCount})
                        </button>
                      );
                    })}
                  </>
                )}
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
          )}

          {filteredTools.length === 0 ? (
            <div className="studio-card rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
              No tools matched your filter in {category.name}.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {filteredTools.map((tool) => (
                <CompactToolCard
                  key={tool.slug}
                  tool={tool}
                  category={category}
                  isFavorite={prefs.favorites.includes(tool.slug)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Sibling Categories */}
      <div className="border-t border-[var(--border-subtle)] pt-6">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Other Categories
        </p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.filter((c) => c.id !== category.id).map((c) => (
            <StudioLink
              key={c.id}
              href={`/categories/${c.id}/`}
              className={`cat-tone-${c.id} inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]`}
            >
              <span
                className="flex size-5 items-center justify-center rounded-md"
                style={{
                  backgroundColor: "var(--cat-chip-bg)",
                  color: "var(--cat-chip-fg)",
                }}
              >
                <CategoryIcon categoryId={c.id} className="size-3" />
              </span>
              <span>{c.name}</span>
            </StudioLink>
          ))}
        </div>
      </div>
    </div>
  );
}
