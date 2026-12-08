"use client";

import {
  ArrowRight,
  Cpu,
  HardDrive,
  Lock,
  Search,
  Star,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "@/components/AppContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import { UniversalSpotlightDrop } from "@/components/UniversalSpotlightDrop";
import {
  CATEGORIES,
  QUICK_STARTER_SLUGS,
  TOOLS,
  getCategoryById,
  getToolBySlug,
  getToolsByCategory,
  type CategoryGroup,
  type CategoryId,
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

function CategoryMotif({ categoryId, color }: { categoryId: CategoryId; color: string }) {
  return (
    <svg
      viewBox="0 0 120 80"
      className="pointer-events-none h-16 w-24 shrink-0 opacity-20 transition-opacity group-hover:opacity-35"
      fill="none"
      aria-hidden="true"
    >
      {categoryId === "images" || categoryId === "design" ? (
        <>
          <rect x="16" y="12" width="88" height="56" rx="10" stroke={color} strokeWidth="2" />
          <circle cx="42" cy="34" r="8" stroke={color} strokeWidth="2" />
          <path d="M24 58L48 38L66 52L82 40L98 58" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </>
      ) : categoryId === "pdf" || categoryId === "text" ? (
        <>
          <rect x="24" y="10" width="52" height="62" rx="7" stroke={color} strokeWidth="2" />
          <rect x="44" y="16" width="52" height="56" rx="7" fill="var(--bg-canvas)" stroke={color} strokeWidth="2" />
          <path d="M54 32H84M54 42H84M54 52H72" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </>
      ) : categoryId === "data" || categoryId === "developer" ? (
        <>
          <rect x="14" y="14" width="92" height="52" rx="8" stroke={color} strokeWidth="2" />
          <path d="M36 32L26 40L36 48M84 32L94 40L84 48M66 28L54 52" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : categoryId === "security" ? (
        <>
          <path d="M60 12L92 24V44C92 60 76 70 60 74C44 70 28 60 28 44V24L60 12Z" stroke={color} strokeWidth="2" />
          <circle cx="60" cy="42" r="9" stroke={color} strokeWidth="2" />
        </>
      ) : (
        <>
          <circle cx="42" cy="40" r="18" stroke={color} strokeWidth="2" />
          <circle cx="76" cy="40" r="18" stroke={color} strokeWidth="2" strokeDasharray="4 4" />
        </>
      )}
    </svg>
  );
}

export function HomeCover() {
  const { prefs, toggleFavorite, setSearchOpen } = useApp();
  const [groupFilter, setGroupFilter] = useState<CategoryGroup | "All">("All");

  const favoriteTools = useMemo(
    () =>
      prefs.favorites
        .map((slug) => getToolBySlug(slug))
        .filter((t): t is ToolEntry => Boolean(t)),
    [prefs.favorites]
  );

  // Merge pinned favorites first, padded up to 6 with curated quick starters and catalog tools.
  const dockTools = useMemo(() => {
    const combined: ToolEntry[] = [];
    const seen = new Set<string>();
    for (const tool of favoriteTools) {
      if (combined.length >= 6) break;
      seen.add(tool.slug);
      combined.push(tool);
    }
    for (const slug of QUICK_STARTER_SLUGS) {
      if (combined.length >= 6) break;
      if (seen.has(slug)) continue;
      const tool = getToolBySlug(slug);
      if (tool) {
        seen.add(slug);
        combined.push(tool);
      }
    }
    for (const tool of TOOLS) {
      if (combined.length >= 6) break;
      if (seen.has(tool.slug)) continue;
      seen.add(tool.slug);
      combined.push(tool);
    }
    return combined;
  }, [favoriteTools]);

  const visibleCategories = useMemo(() => {
    if (groupFilter === "All") return CATEGORIES;
    return CATEGORIES.filter((cat) => cat.group === groupFilter);
  }, [groupFilter]);

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* 1. Hero + Universal Drop Spotlight */}
      <section aria-labelledby="hero-heading" className="space-y-8 pt-2 sm:pt-4">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)] sm:px-3.5 sm:text-xs">
            <span className="size-2 shrink-0 rounded-full bg-[var(--accent)]" />
            <span className="font-[family-name:var(--font-mono)] text-[var(--text-primary)]">
              {TOOLS.length} Browser Tools
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span>Zero Uploads</span>
          </div>

          <h1
            id="hero-heading"
            className="mt-5 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-6xl sm:leading-[1.05]"
          >
            One quiet studio.{" "}
            <span className="text-[var(--accent)]">Everything local.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            Media, PDF, image, and data utilities engineered for privacy. Drop a file, jump with{" "}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <Search className="size-3 text-[var(--accent)]" />
              Ctrl K
            </button>{" "}
            or browse any tool below.
          </p>
        </div>

        <UniversalSpotlightDrop />
      </section>

      {/* 2. Pinned & Quick Workflow Dock */}
      <section aria-labelledby="dock-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="dock-heading"
              className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              Quick Workflow Dock
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Pinned favorites appear first—tap the star on any workbench to customize your dock.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {favoriteTools.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
                <Star className="size-3.5 fill-[var(--amber)] text-[var(--amber)]" />
                {favoriteTools.length} pinned
              </span>
            )}
            <StudioLink
              href="/recent/"
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              View all →
            </StudioLink>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dockTools.map((tool) => {
            const cat = getCategoryById(tool.categoryId);
            const isFav = prefs.favorites.includes(tool.slug);
            return (
              <div
                key={tool.slug}
                className="studio-card group flex items-center justify-between gap-3 rounded-2xl p-3.5 transition hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
              >
                <StudioLink
                  href={`/tools/${tool.slug}/`}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <div
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                    style={{ color: cat?.accentVar ?? "var(--accent)" }}
                  >
                    <CategoryIcon categoryId={tool.categoryId} className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                        {tool.name}
                      </span>
                      <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium text-[var(--accent)]">
                        {cat?.badgeText}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[var(--text-muted)]">
                      {tool.tagline}
                    </p>
                  </div>
                </StudioLink>
                <button
                  type="button"
                  onClick={() => toggleFavorite(tool.slug)}
                  aria-label={isFav ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
                  aria-pressed={isFav}
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-[var(--text-muted)] transition hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]"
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
            );
          })}
        </div>
      </section>

      {/* 3. Modular Bento Category Matrix */}
      <section aria-labelledby="categories-heading" className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent)]">
              Modular Directory
            </p>
            <h2
              id="categories-heading"
              className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
            >
              Explore {CATEGORIES.length} capability tracks
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter category groups"
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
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
                      ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {group}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleCategories.map((cat, idx) => {
            const catTools = getToolsByCategory(cat.id);
            const isHeroSpan = groupFilter === "All" && idx === 0;
            return (
              <div
                key={cat.id}
                className={`studio-card group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-[var(--border-strong)] ${
                  isHeroSpan ? "lg:col-span-2" : ""
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div
                        className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                        style={{ color: cat.accentVar }}
                      >
                        <CategoryIcon categoryId={cat.id} className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <h3 className="font-[family-name:var(--font-display)] text-lg font-bold leading-snug text-[var(--text-primary)]">
                            {cat.name}
                          </h3>
                          <span className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium text-[var(--text-muted)]">
                            {cat.badgeText}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                          {cat.group} · {catTools.length}{" "}
                          {catTools.length === 1 ? "tool" : "tools"}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isHeroSpan && (
                        <div className="hidden sm:block">
                          <CategoryMotif categoryId={cat.id} color={cat.accentVar} />
                        </div>
                      )}
                      <StudioLink
                        href={`/categories/${cat.id}/`}
                        aria-label={`Browse ${cat.name}`}
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]"
                      >
                        <ArrowRight className="size-4" />
                      </StudioLink>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {cat.description}
                  </p>
                </div>

                {/* Category tool pills */}
                <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-4">
                  {catTools.map((tool) => (
                    <StudioLink
                      key={tool.slug}
                      href={`/tools/${tool.slug}/`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                    >
                      <span
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: cat.accentVar }}
                      />
                      <span>{tool.name}</span>
                    </StudioLink>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Local-First Architecture Proof Strip */}
      <section
        aria-labelledby="architecture-heading"
        className="studio-card rounded-3xl p-6 sm:p-8"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent)]">
              Architecture
            </p>
            <h2
              id="architecture-heading"
              className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              Private compute by design
            </h2>
          </div>
          <StudioLink
            href="/privacy/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            <span>Inspect live browser capabilities</span>
            <ArrowRight className="size-4" />
          </StudioLink>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ARCHITECTURE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="studio-card-elevated rounded-2xl p-4"
              >
                <div
                  className="flex size-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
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
