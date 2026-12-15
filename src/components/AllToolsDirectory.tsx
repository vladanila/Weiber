"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import { useState } from "react";
import { CategoryIcon, ToolIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import {
  CATEGORIES,
  TOOLS,
  getToolsByCategory,
} from "@/data/catalog";

export function AllToolsDirectory() {
  const [openFaqSlug, setOpenFaqSlug] = useState<string | null>(null);

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="space-y-4">
        <div className="space-y-2">
          <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent)]">
            Complete Directory
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            All {TOOLS.length} tools
          </h1>
          <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
            Every browser-local utility in Weiber across {CATEGORIES.length} categories. Zero uploads, zero sign-up, static export ready.
          </p>
        </div>

        {/* Category Jump Pills */}
        <nav aria-label="Jump to category" className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const count = getToolsByCategory(cat.id).length;
            return (
              <a
                key={cat.id}
                href={`#${cat.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
              >
                <span>{cat.shortLabel}</span>
                <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                  {count}
                </span>
              </a>
            );
          })}
        </nav>
      </section>

      {/* Categories at a glance */}
      <section className="space-y-3">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
          Categories at a glance
        </h2>
        <div className="studio-card overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Tools</th>
                <th className="px-4 py-3 font-semibold">What it covers</th>
                <th className="px-4 py-3 font-semibold">Featured</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {CATEGORIES.map((cat) => {
                const catTools = getToolsByCategory(cat.id);
                const featured = catTools.filter((t) => t.featured).slice(0, 2);
                const highlights = featured.length > 0 ? featured : catTools.slice(0, 2);
                return (
                  <tr key={cat.id} className="hover:bg-[var(--bg-elevated)]/30">
                    <td className="px-4 py-3 font-semibold">
                      <StudioLink
                        href={`/categories/${cat.id}/`}
                        className="inline-flex items-center gap-2 text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        <span style={{ color: cat.accentVar }}>
                          <CategoryIcon categoryId={cat.id} className="size-3.5" />
                        </span>
                        <span>{cat.name}</span>
                      </StudioLink>
                    </td>
                    <td className="px-4 py-3 font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                      {catTools.length}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      {cat.tagline}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {highlights.map((t) => (
                          <StudioLink
                            key={t.slug}
                            href={`/tools/${t.slug}/`}
                            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                          >
                            {t.name}
                          </StudioLink>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Per-Category Sections */}
      <div className="space-y-10">
        {CATEGORIES.map((cat) => {
          const catTools = getToolsByCategory(cat.id);
          return (
            <section key={cat.id} id={cat.id} className="scroll-mt-24 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex size-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                    style={{ color: cat.accentVar }}
                  >
                    <CategoryIcon categoryId={cat.id} className="size-4" />
                  </span>
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text-primary)]">
                    {cat.name}
                  </h2>
                  <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
                    ({catTools.length})
                  </span>
                </div>
                <StudioLink
                  href={`/categories/${cat.id}/`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  <span>Open {cat.shortLabel}</span>
                  <ArrowRight className="size-3.5" />
                </StudioLink>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {catTools.map((tool) => {
                  const isOpen = openFaqSlug === tool.slug;
                  return (
                    <div
                      key={tool.slug}
                      className="studio-card flex flex-col justify-between rounded-2xl p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <StudioLink
                            href={`/tools/${tool.slug}/`}
                            className="flex items-center gap-2.5 font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                          >
                            <span
                              className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                              style={{ color: cat.accentVar }}
                            >
                              <ToolIcon
                                slug={tool.slug}
                                categoryId={tool.categoryId}
                                className="size-3.5"
                              />
                            </span>
                            <span className="text-sm font-bold">{tool.name}</span>
                          </StudioLink>
                          {tool.formatBadge && (
                            <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                              {tool.formatBadge}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 line-clamp-2 text-xs text-[var(--text-secondary)]">
                          {tool.description}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenFaqSlug((prev) =>
                              prev === tool.slug ? null : tool.slug
                            )
                          }
                          className="inline-flex items-center gap-1 font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <span>Quick info</span>
                          <ChevronDown
                            className={`size-3 transition-transform ${
                              isOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        <StudioLink
                          href={`/tools/${tool.slug}/`}
                          className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                        >
                          <span>Open</span>
                          <ArrowRight className="size-3" />
                        </StudioLink>
                      </div>

                      {isOpen && (
                        <div className="mt-2.5 space-y-1.5 rounded-xl bg-[var(--bg-elevated)]/60 p-2.5 text-[11px] text-[var(--text-secondary)]">
                          <p className="font-semibold text-[var(--text-primary)]">
                            Engine: {tool.engineTarget}
                          </p>
                          <p>Capabilities: {tool.capabilities.join(" · ")}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
