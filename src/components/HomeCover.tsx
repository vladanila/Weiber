"use client";

import {
  ArrowRight,
  Cpu,
  HardDrive,
  Lock,
  Search,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "@/components/AppContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import {
  CompactToolCard,
  FeaturedToolCard,
  SectionHeader,
} from "@/components/StudioCards";
import { StudioLink } from "@/components/StudioLink";
import { UniversalSpotlightDrop } from "@/components/UniversalSpotlightDrop";
import { WeiberLogo } from "@/components/WeiberLogo";
import {
  CATEGORIES,
  HOME_FEATURED_SLUGS,
  HOME_POPULAR_SLUGS,
  TOOLS,
  getCategoryById,
  getToolBySlug,
  getToolsByCategory,
  type CategoryGroup,
  type ToolEntry,
} from "@/data/catalog";

const GROUP_FILTERS: Array<CategoryGroup | "All"> = [
  "All",
  "Documents & Data",
  "Media & Design",
  "Dev & Security",
  "Core Utilities",
];

const ARCHITECTURE_PILLARS = [
  {
    icon: Lock,
    title: "Zero Server Uploads",
    body: "Files are read strictly by this browser tab via File and Clipboard APIs.",
    accent: "var(--accent)",
  },
  {
    icon: Cpu,
    title: "Worker & Canvas Ready",
    body: "Every tool executes locally using Web Workers, OffscreenCanvas, Web Crypto, or Web Audio.",
    accent: "var(--sky)",
  },
  {
    icon: HardDrive,
    title: "Local Vault Storage",
    body: "Favorites, preferences, and optional cached files stay inside localStorage and IndexedDB.",
    accent: "var(--amber)",
  },
  {
    icon: WifiOff,
    title: "Static Export & Offline",
    body: "Pre-rendered Next.js static bundle engineered to stay fast and functional without a backend.",
    accent: "var(--emerald)",
  },
];

export function HomeCover() {
  const { prefs, toggleFavorite, setSearchOpen } = useApp();
  const [groupFilter, setGroupFilter] = useState<CategoryGroup | "All">("All");

  const featuredTools = useMemo(
    () =>
      HOME_FEATURED_SLUGS.map((slug) => getToolBySlug(slug)).filter(
        (t): t is ToolEntry => Boolean(t)
      ),
    []
  );

  const popularTools = useMemo(() => {
    const featuredSet = new Set(HOME_FEATURED_SLUGS);
    const combined: ToolEntry[] = [];
    const seen = new Set<string>();

    // Show non-featured pinned favorites first so stars are immediately useful on Home.
    for (const slug of prefs.favorites) {
      if (featuredSet.has(slug) || seen.has(slug)) continue;
      const tool = getToolBySlug(slug);
      if (tool) {
        seen.add(slug);
        combined.push(tool);
      }
    }

    for (const slug of HOME_POPULAR_SLUGS) {
      if (combined.length >= 8) break;
      if (seen.has(slug)) continue;
      const tool = getToolBySlug(slug);
      if (tool) {
        seen.add(slug);
        combined.push(tool);
      }
    }

    for (const tool of TOOLS) {
      if (combined.length >= 8) break;
      if (featuredSet.has(tool.slug) || seen.has(tool.slug)) continue;
      seen.add(tool.slug);
      combined.push(tool);
    }

    return combined.slice(0, 8);
  }, [prefs.favorites]);

  const visibleCategories = useMemo(() => {
    if (groupFilter === "All") return CATEGORIES;
    return CATEGORIES.filter((cat) => cat.group === groupFilter);
  }, [groupFilter]);

  return (
    <div className="anim-page space-y-8 sm:space-y-10">
      {/* 1. Compact Editorial Hero with Big Brand Logo + Oversized Watermark */}
      <section aria-labelledby="hero-heading" className="space-y-3">
        <div className="cat-tone-security group relative overflow-hidden rounded-3xl border border-[var(--cat-border)] bg-[var(--cat-bg)] px-6 py-5 sm:px-8 sm:py-6">
          {/* Oversized faint logo watermark anchored on right */}
          <div
            className="studio-watermark-hover pointer-events-none absolute -bottom-6 -right-4 sm:-bottom-8 sm:right-6"
            style={{ color: "var(--cat-watermark)" }}
            aria-hidden="true"
          >
            <WeiberLogo
              variant="watermark"
              className="size-40 sm:size-52"
            />
          </div>

          <div className="relative z-10 flex max-w-3xl flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3">
                <WeiberLogo className="size-12 shrink-0 sm:size-14" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold text-[var(--text-secondary)]">
                      00
                    </span>
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      Browser Utility Studio
                    </span>
                  </div>
                  <h1
                    id="hero-heading"
                    className="mt-1 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl sm:leading-[1.05]"
                  >
                    Weiber tools
                  </h1>
                </div>
              </div>
            </div>

            <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Work with PDFs, images, data, and archives privately in your browser—zero server uploads.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span
                className="inline-flex items-center rounded-lg px-3 py-1 font-[family-name:var(--font-mono)] text-xs font-bold"
                style={{
                  backgroundColor: "var(--ink-pill-bg)",
                  color: "var(--ink-pill-fg)",
                }}
              >
                {TOOLS.length} tools
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: "var(--local-dot)" }}
                />
                Everything runs locally
              </span>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
              >
                <Search className="size-3.5 text-[var(--accent)]" />
                <span>Quick search</span>
                <kbd className="rounded bg-[var(--bg-elevated)] px-1 font-[family-name:var(--font-mono)] text-[10px] text-[var(--text-muted)]">
                  Ctrl K
                </kbd>
              </button>
            </div>
          </div>
        </div>

        {/* Sleek single-bar input router directly below hero */}
        <UniversalSpotlightDrop />

        {/* Common Tasks Intent Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
          <span className="mr-1 font-semibold text-[var(--text-muted)]">Common tasks:</span>
          {[
            { label: "Signature Extractor", slug: "signature-extractor" },
            { label: "Remove Background", slug: "remove-solid-bg" },
            { label: "Remove PDF Metadata", slug: "pdf-strip-metadata" },
            { label: "YAML ⇄ JSON", slug: "yaml-json" },
            { label: "Decode JWT", slug: "jwt-decoder" },
            { label: "2FA TOTP", slug: "totp-generator" },
            { label: "Glassmorphism", slug: "glass-generator" },
            { label: "Cron Helper", slug: "cron-helper" },
          ].map((task) => (
            <StudioLink
              key={task.slug}
              href={`/tools/${task.slug}/`}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {task.label}
            </StudioLink>
          ))}
        </div>
      </section>

      {/* 2. Pinned Tools Quick-Launch Strip (shown when user has pinned favorites) */}
      {prefs.favorites.length > 0 && (
        <section aria-label="Pinned tools" className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Your Pinned Tools ({prefs.favorites.length})
            </span>
            <StudioLink
              href="/recent/"
              className="font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)]"
            >
              Manage →
            </StudioLink>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {prefs.favorites
              .map((slug) => getToolBySlug(slug))
              .filter((t): t is ToolEntry => Boolean(t))
              .map((tool) => {
                const cat = getCategoryById(tool.categoryId);
                return (
                  <StudioLink
                    key={tool.slug}
                    href={`/tools/${tool.slug}/`}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-2xs transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: cat?.accentVar ?? "var(--accent)" }}
                    />
                    <span>{tool.name}</span>
                  </StudioLink>
                );
              })}
          </div>
        </section>
      )}

      {/* 2. Featured Tools Showcase (Above the fold on desktop) */}
      <section aria-labelledby="featured-heading" className="space-y-4">
        <SectionHeader
          id="featured-heading"
          title="Featured"
          rightSlot={
            <StudioLink
              href="/categories/pdf/"
              className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)]"
            >
              Browse categories →
            </StudioLink>
          }
        />

        <div className="grid gap-5 md:grid-cols-3">
          {featuredTools.map((tool) => (
            <FeaturedToolCard
              key={tool.slug}
              tool={tool}
              category={getCategoryById(tool.categoryId)}
              isFavorite={prefs.favorites.includes(tool.slug)}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      </section>

      {/* 3. Popular Tools 4-Column Compact Grid */}
      <section aria-labelledby="popular-heading" className="space-y-4">
        <SectionHeader
          id="popular-heading"
          title="Popular"
          rightSlot={
            <StudioLink
              href="/recent/"
              className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)]"
            >
              Recent &amp; pinned →
            </StudioLink>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {popularTools.map((tool) => (
            <CompactToolCard
              key={tool.slug}
              tool={tool}
              category={getCategoryById(tool.categoryId)}
              isFavorite={prefs.favorites.includes(tool.slug)}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      </section>

      {/* 4. Numbered Categories Directory */}
      <section aria-labelledby="categories-heading" className="space-y-5">
        <SectionHeader
          id="categories-heading"
          title="Categories"
          rightSlot={
            <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
              {visibleCategories.length} of {CATEGORIES.length} tracks
            </span>
          }
        />

        <div
          role="tablist"
          aria-label="Filter category groups"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {GROUP_FILTERS.map((group) => {
            const active = groupFilter === group;
            return (
              <button
                key={group}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setGroupFilter(group)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[var(--ink-pill-bg)] text-[var(--ink-pill-fg)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleCategories.map((cat) => {
            const catTools = getToolsByCategory(cat.id);
            return (
              <div
                key={cat.id}
                className={`cat-tone-${cat.id} group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--cat-border)] bg-[var(--cat-bg)] p-5 transition duration-150 hover:-translate-y-0.5 hover:border-[var(--border-strong)]`}
              >
                {/* Oversized category logo watermark */}
                <div
                  className="studio-watermark-hover pointer-events-none absolute -bottom-4 -right-3"
                  style={{ color: "var(--cat-watermark)" }}
                  aria-hidden="true"
                >
                  <CategoryIcon
                    categoryId={cat.id}
                    className="size-28"
                    strokeWidth={1.65}
                  />
                </div>

                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold text-[var(--text-secondary)]">
                        {cat.indexLabel}
                      </span>
                      <span className="text-xs font-medium text-[var(--text-secondary)]">
                        {cat.group}
                      </span>
                    </div>

                    <StudioLink
                      href={`/categories/${cat.id}/`}
                      aria-label={`Browse ${cat.name}`}
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition group-hover:border-[var(--border-strong)]"
                    >
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </StudioLink>
                  </div>

                  <StudioLink href={`/categories/${cat.id}/`} className="mt-3 block">
                    <h3 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--text-primary)]">
                      {cat.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {cat.description}
                    </p>
                  </StudioLink>
                </div>

                {/* Count + direct tool pills */}
                <div className="relative z-10 mt-5 flex flex-wrap items-center gap-1.5 pt-1">
                  <span
                    className="mr-1 rounded-md px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-bold"
                    style={{
                      backgroundColor: "var(--ink-pill-bg)",
                      color: "var(--ink-pill-fg)",
                    }}
                  >
                    {catTools.length} {catTools.length === 1 ? "tool" : "tools"}
                  </span>
                  {catTools.slice(0, 5).map((tool) => (
                    <StudioLink
                      key={tool.slug}
                      href={`/tools/${tool.slug}/`}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:text-[var(--accent)]"
                    >
                      {tool.name}
                    </StudioLink>
                  ))}
                  {catTools.length > 5 && (
                    <StudioLink
                      href={`/categories/${cat.id}/`}
                      className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/70 px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      +{catTools.length - 5} more →
                    </StudioLink>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Local-First Architecture Strip */}
      <section aria-labelledby="architecture-heading" className="space-y-4">
        <SectionHeader
          id="architecture-heading"
          title="Architecture"
          rightSlot={
            <StudioLink
              href="/privacy/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <span>Inspect live capabilities</span>
              <ArrowRight className="size-3.5" />
            </StudioLink>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ARCHITECTURE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="studio-card rounded-2xl p-4"
              >
                <div
                  className="flex size-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                  style={{ color: item.accent }}
                >
                  <Icon className="size-4" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
