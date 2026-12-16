"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  Cpu,
  Grid,
  Home,
  Info,
  Keyboard,
  Menu,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Shield,
  Star,
  Sun,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useApp } from "@/components/AppContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import { WeiberLogo } from "@/components/WeiberLogo";
import {
  CATEGORIES,
  TOOLS,
  formatBytes,
  getCategoryById,
  getToolBySlug,
  getToolsByCategory,
  type CategoryId,
} from "@/data/catalog";

export function StudioShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    prefs,
    resolvedTheme,
    setTheme,
    toggleTheme,
    searchOpen,
    setSearchOpen,
    toasts,
    dismissToast,
    stagedInput,
  } = useApp();

  const [exploreOpen, setExploreOpen] = useState(false);
  const [localOpen, setLocalOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [expandedRailCat, setExpandedRailCat] = useState<string | null>(null);

  const activeCategoryId = useMemo(() => {
    if (!pathname) return null;
    if (pathname.startsWith("/categories/")) {
      const seg = pathname.split("/")[2];
      return seg || null;
    }
    if (pathname.startsWith("/tools/")) {
      const slug = pathname.split("/")[2];
      return slug ? getToolBySlug(slug)?.categoryId ?? null : null;
    }
    return null;
  }, [pathname]);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryId | "all">("all");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const exploreRef = useRef<HTMLDivElement | null>(null);
  const localRef = useRef<HTMLDivElement | null>(null);

  const searchDialogRef = useRef<HTMLDivElement | null>(null);
  const shortcutsDialogRef = useRef<HTMLDivElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = searchOpen ? searchDialogRef.current
      : shortcutsOpen ? shortcutsDialogRef.current
      : mobileDrawerOpen ? drawerRef.current : null;
    if (!dialog) return;
    const opener = document.activeElement;
    const controls = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'a[href], button:enabled, input:enabled, [tabindex="0"]'
    )).filter((element) => element.getClientRects().length > 0);
    (searchOpen ? searchInputRef.current : controls()[0])?.focus();
    const handleTab = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const nodes = controls();
      const first = nodes[0];
      const last = nodes.at(-1);
      if (!first || !last) return;
      if (!dialog.contains(document.activeElement) ||
          document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener("keydown", handleTab);
    return () => {
      document.removeEventListener("keydown", handleTab);
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [searchOpen, shortcutsOpen, mobileDrawerOpen]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (exploreRef.current && !exploreRef.current.contains(target)) {
        setExploreOpen(false);
      }
      if (localRef.current && !localRef.current.contains(target)) {
        setLocalOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExploreOpen(false);
        setLocalOpen(false);
        setMobileDrawerOpen(false);
        setShortcutsOpen(false);
        setSearchOpen(false);
        setActiveCategory("all");
        setSelectedIndex(0);
        setQuery("");
        return;
      }
      if (e.key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (
          tag !== "input" &&
          tag !== "textarea" &&
          tag !== "select" &&
          !target?.isContentEditable
        ) {
          e.preventDefault();
          setShortcutsOpen((prev) => !prev);
        }
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [setSearchOpen]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = TOOLS.filter((tool) => {
      if (activeCategory !== "all" && tool.categoryId !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.tagline.toLowerCase().includes(q) ||
        tool.tags.some((tag) => tag.includes(q)) ||
        tool.categoryId.includes(q) || tool.slug.includes(q) || tool.engineTarget.toLowerCase().includes(q)
      );
    });

    if (!q && activeCategory === "all") {
      const favSet = new Set(prefs.favorites);
      const recentOrder = new Map(
        prefs.recentTools.map((rec, idx) => [rec.slug, idx])
      );
      filtered.sort((a, b) => {
        const aFav = favSet.has(a.slug) ? 0 : 1;
        const bFav = favSet.has(b.slug) ? 0 : 1;
        if (aFav !== bFav) return aFav - bFav;
        const aRec = recentOrder.has(a.slug) ? recentOrder.get(a.slug)! : 999;
        const bRec = recentOrder.has(b.slug) ? recentOrder.get(b.slug)! : 999;
        return aRec - bRec;
      });
    }

    return filtered.slice(0, 14);
  }, [query, activeCategory, prefs.favorites, prefs.recentTools]);

  const handleCloseSearch = () => {
    setSearchOpen(false);
    setQuery("");
    setActiveCategory("all");
    setSelectedIndex(0);
  };

  const handleSelectTool = (slug: string) => {
    handleCloseSearch();
    router.push(`/tools/${slug}/`);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (searchResults.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex(
        (prev) => (prev - 1 + searchResults.length) % searchResults.length
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = searchResults[selectedIndex] ?? searchResults[0];
      if (target) handleSelectTool(target.slug);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] studio-grid-bg">
      {/* Top Studio Bar */}
      <header className="sticky top-0 z-40 glass-bar">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Brand + Explore Mega Popover */}
          <div className="flex items-center gap-2 sm:gap-3">
            <StudioLink
              href="/"
              aria-label="Weiber home"
              className="group flex items-center gap-2.5 rounded-xl px-1.5 py-1 transition hover:bg-[var(--bg-elevated)]"
            >
              <WeiberLogo className="size-7 shrink-0" />
              <span className="hidden min-[365px]:inline font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--text-primary)]">
                weiber
              </span>
            </StudioLink>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open categories menu"
              className="flex size-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] md:hidden"
            >
              <Menu className="size-4" />
            </button>

            <div className="relative hidden md:block" ref={exploreRef}>
              <button
                type="button"
                onClick={() => setExploreOpen((prev) => !prev)}
                aria-expanded={exploreOpen}
                className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <Compass className="size-4 text-[var(--accent)]" />
                <span>Explore</span>
                <ChevronDown
                  className={`size-3.5 transition-transform ${
                    exploreOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {exploreOpen && (
                <div className="glass-floating anim-spotlight absolute left-0 top-full mt-2 w-[640px] rounded-2xl p-4">
                  <div className="mb-3 flex items-center justify-between px-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {CATEGORIES.length} Categories · {TOOLS.length} Tools
                    </span>
                    <StudioLink
                      href="/recent/"
                      onClick={() => setExploreOpen(false)}
                      className="flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                    >
                      <Clock className="size-3.5" />
                      Recent ({prefs.recentTools.length})
                    </StudioLink>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {CATEGORIES.map((cat) => {
                      const count = getToolsByCategory(cat.id).length;
                      return (
                        <StudioLink
                          key={cat.id}
                          href={`/categories/${cat.id}/`}
                          onClick={() => setExploreOpen(false)}
                          className="group flex items-center gap-3 rounded-xl border border-transparent p-2.5 transition hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]"
                        >
                          <div
                            className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                            style={{ color: cat.accentVar }}
                          >
                            <CategoryIcon categoryId={cat.id} className="size-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                {cat.name}
                              </span>
                              <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
                                {count}
                              </span>
                            </div>
                            <p className="truncate text-xs text-[var(--text-muted)]">
                              {cat.tagline}
                            </p>
                          </div>
                        </StudioLink>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Center: Spotlight Trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden min-w-0 max-w-md flex-1 items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)] sm:flex"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="size-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                Jump to a tool, format, or category…
              </span>
            </span>
            <kbd className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-secondary)]">
              Ctrl K
            </kbd>
          </button>

          {/* Right: Local Engine Popover, Recent, Theme, Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open command search"
              className="flex size-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] sm:hidden"
            >
              <Search className="size-4" />
            </button>

            <div className="relative hidden sm:block" ref={localRef}>
              <button
                type="button"
                onClick={() => setLocalOpen((prev) => !prev)}
                aria-expanded={localOpen}
                className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:border-[var(--accent)]"
              >
                <span className="size-2 rounded-full bg-[var(--accent)]" />
                <span>Local</span>
              </button>

              {localOpen && (
                <div className="glass-floating anim-spotlight absolute right-0 top-full mt-2 w-72 rounded-2xl p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <Shield className="size-4 text-[var(--accent)]" />
                    <span>Zero-Upload Architecture</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Your files stay on this device. Opening a tool for the first time can require a connection. Previously visited tools may work offline.
                  </p>
                  <div className="mt-3 space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--text-muted)]">Server uploads</span>
                      <span className="font-[family-name:var(--font-mono)] font-semibold text-[var(--accent)]">
                        0 bytes
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--text-muted)]">Handoff buffer</span>
                      <span className="font-[family-name:var(--font-mono)] text-[var(--text-primary)]">
                        {stagedInput ? formatBytes(stagedInput.size) : "Empty"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--text-muted)]">Pinned favorites</span>
                      <span className="font-[family-name:var(--font-mono)] text-[var(--text-primary)]">
                        {prefs.favorites.length}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <StudioLink
                      href="/privacy/"
                      onClick={() => setLocalOpen(false)}
                      className="font-medium text-[var(--accent)] hover:underline"
                    >
                      Inspect browser capabilities →
                    </StudioLink>
                  </div>
                </div>
              )}
            </div>

            <StudioLink
              href="/recent/"
              aria-label="Recent tools"
              className={`hidden size-9 items-center justify-center rounded-lg border transition sm:flex ${
                pathname === "/recent/"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Clock className="size-4" />
            </StudioLink>

            <a
              href="https://github.com/vladanila/Weiber"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Weiber on GitHub"
              title="View on GitHub"
              className="hidden lg:flex size-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="size-4"
                aria-hidden="true"
              >
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
            </a>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="hidden size-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] lg:flex"
            >
              <Keyboard className="size-4" />
            </button>

            <div
              role="group"
              aria-label="Theme switcher"
              className="hidden items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 lg:flex"
            >
              {(
                [
                  { id: "light", label: "Light", icon: Sun },
                  { id: "dark", label: "Dark", icon: Moon },
                  { id: "system", label: "Auto", icon: Monitor },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = prefs.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTheme(id)}
                    aria-pressed={active}
                    title={`${label} theme`}
                    className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                      active
                        ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-2xs"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span className="hidden lg:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              className="flex size-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] lg:hidden"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="size-4 text-[var(--amber)]" />
              ) : (
                <Moon className="size-4 text-[var(--indigo)]" />
              )}
            </button>

            <StudioLink
              href="/settings/"
              aria-label="Settings"
              className={`hidden sm:flex size-9 items-center justify-center rounded-lg border transition ${
                pathname === "/settings/"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Settings className="size-4" />
            </StudioLink>
          </div>
        </div>
      </header>

      {/* Main Page Content + Desktop Sticky Category Rail */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 pb-24 pt-6 sm:px-6 md:pb-12">
        <aside
          aria-label="Category navigation"
          className={`hidden shrink-0 transition-all duration-200 xl:block ${
            railCollapsed ? "w-14" : "w-56"
          }`}
        >
          <div className="sticky top-20 space-y-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 shadow-xs">
            <div className="flex items-center justify-between gap-1">
              <StudioLink
                href="/"
                title="Studio Cover"
                className={`flex flex-1 items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                  pathname === "/"
                    ? "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Home className="size-3.5 shrink-0 text-[var(--accent)]" />
                  {!railCollapsed && <span>Home</span>}
                </span>
              </StudioLink>
              {!railCollapsed && (
                <StudioLink
                  href="/tools/"
                  title="All tools directory"
                  className={`rounded-lg px-2 py-1 font-[family-name:var(--font-mono)] text-[11px] font-semibold transition ${
                    pathname === "/tools/"
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  All {TOOLS.length}
                </StudioLink>
              )}
              {!railCollapsed && (
                <button
                  type="button"
                  onClick={() => setRailCollapsed(true)}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <PanelLeftClose className="size-3.5" />
                </button>
              )}
            </div>

            {railCollapsed && (
              <button
                type="button"
                onClick={() => setRailCollapsed(false)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="flex w-full items-center justify-center rounded-xl py-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <PanelLeftOpen className="size-3.5" />
              </button>
            )}

            <div className="my-1 h-px bg-[var(--border-subtle)]" />

            {CATEGORIES.map((cat) => {
              const catTools = getToolsByCategory(cat.id);
              const count = catTools.length;
              const active = activeCategoryId === cat.id;
              const isExpanded = !railCollapsed && expandedRailCat === cat.id;
              return (
                <div key={cat.id} className="space-y-0.5">
                  <div
                    className={`group flex items-center gap-1 rounded-xl border px-2 py-1.5 text-xs transition ${
                      railCollapsed ? "justify-center" : ""
                    } ${
                      active
                        ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)] shadow-2xs"
                        : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <StudioLink
                      href={`/categories/${cat.id}/`}
                      title={cat.name}
                      className={`flex min-w-0 flex-1 items-center gap-2.5 ${
                        railCollapsed ? "justify-center" : ""
                      }`}
                    >
                      <span
                        className="flex size-6 shrink-0 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                        style={{ color: cat.accentVar }}
                      >
                        <CategoryIcon categoryId={cat.id} className="size-3.5" />
                      </span>
                      {!railCollapsed && (
                        <>
                          <span className="min-w-0 flex-1 truncate">{cat.shortLabel}</span>
                          <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                            {count}
                          </span>
                        </>
                      )}
                    </StudioLink>
                    {!railCollapsed && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRailCat((prev) => (prev === cat.id ? null : cat.id))
                        }
                        aria-label={`Toggle ${cat.shortLabel} preview`}
                        className="flex size-5 shrink-0 items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <ChevronRight
                          className={`size-3 transition-transform ${
                            isExpanded ? "rotate-90 text-[var(--accent)]" : ""
                          }`}
                        />
                      </button>
                    )}
                  </div>
                  {isExpanded && (
                    <div className="ml-8 space-y-0.5 border-l border-[var(--border-subtle)] pl-2.5 py-0.5">
                      {catTools.slice(0, 3).map((t) => (
                        <StudioLink
                          key={t.slug}
                          href={`/tools/${t.slug}/`}
                          className="block truncate rounded-lg px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)]"
                        >
                          {t.name}
                        </StudioLink>
                      ))}
                      <StudioLink
                        href={`/categories/${cat.id}/`}
                        className="block px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold text-[var(--accent)] hover:underline"
                      >
                        All {count} →
                      </StudioLink>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="my-1 h-px bg-[var(--border-subtle)]" />

            <StudioLink
              href="/recent/"
              title="Recent"
              className={`flex items-center rounded-xl px-2.5 py-1.5 text-xs transition ${
                railCollapsed ? "justify-center" : "justify-between"
              } ${
                pathname?.startsWith("/recent")
                  ? "bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span className="flex items-center gap-2">
                <Clock className="size-3.5 shrink-0 text-[var(--text-muted)]" />
                {!railCollapsed && <span>Recent</span>}
              </span>
              {!railCollapsed && (
                <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                  {prefs.recentTools.length}
                </span>
              )}
            </StudioLink>
          </div>
        </aside>

        <main key={pathname} className="anim-page min-w-0 flex-1">
          {children}
        </main>
      </div>

      {/* Minimalist Studio Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <WeiberLogo className="size-7 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Weiber
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Browser utility studio · Static export · Zero uploads
              </p>
            </div>
          </div>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--text-secondary)]"
          >
            <StudioLink href="/" className="hover:text-[var(--text-primary)]">
              Studio Cover
            </StudioLink>
            <StudioLink href="/tools/" className="hover:text-[var(--text-primary)]">
              All Tools ({TOOLS.length})
            </StudioLink>
            <StudioLink href="/recent/" className="hover:text-[var(--text-primary)]">
              Recent
            </StudioLink>
            <StudioLink href="/privacy/" className="hover:text-[var(--text-primary)]">
              Privacy & Capabilities
            </StudioLink>
            <StudioLink href="/settings/" className="hover:text-[var(--text-primary)]">
              Settings
            </StudioLink>
          </nav>
        </div>
      </footer>

      {/* Mobile Floating Bottom Dock */}
      <nav
        aria-label="Mobile dock"
        className="fixed inset-x-4 bottom-4 z-40 flex items-center justify-around rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-glass)] p-2 shadow-lg backdrop-blur-md md:hidden"
      >
        <StudioLink
          href="/"
          className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-medium ${
            pathname === "/"
              ? "text-[var(--accent)]"
              : "text-[var(--text-secondary)]"
          }`}
        >
          <Home className="size-4" />
          <span>Cover</span>
        </StudioLink>
        <StudioLink
          href="/categories/images/"
          className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-medium ${
            pathname.startsWith("/categories")
              ? "text-[var(--accent)]"
              : "text-[var(--text-secondary)]"
          }`}
        >
          <Grid className="size-4" />
          <span>Browse</span>
        </StudioLink>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex size-10 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] shadow-sm"
          aria-label="Search tools"
        >
          <Search className="size-4" />
        </button>
        <StudioLink
          href="/privacy/"
          className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-medium ${
            pathname === "/privacy/"
              ? "text-[var(--accent)]"
              : "text-[var(--text-secondary)]"
          }`}
        >
          <Cpu className="size-4" />
          <span>Privacy</span>
        </StudioLink>
        <StudioLink
          href="/settings/"
          className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-medium ${
            pathname === "/settings/"
              ? "text-[var(--accent)]"
              : "text-[var(--text-secondary)]"
          }`}
        >
          <Settings className="size-4" />
          <span>Settings</span>
        </StudioLink>
      </nav>

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 right-4 z-50 flex flex-col items-end gap-2 md:bottom-5"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="glass-floating anim-spotlight pointer-events-auto flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]"
          >
            {toast.tone === "success" ? (
              <CheckCircle2 className="size-4 shrink-0 text-[var(--accent)]" />
            ) : toast.tone === "warn" ? (
              <AlertTriangle className="size-4 shrink-0 text-[var(--amber)]" />
            ) : (
              <Info className="size-4 shrink-0 text-[var(--sky)]" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Mobile Category Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-xs md:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile categories"
            className="anim-drawer flex h-full w-80 max-w-[85vw] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3.5">
              <StudioLink
                href="/"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex items-center gap-2.5"
              >
                <WeiberLogo className="size-7" />
                <span className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight text-[var(--text-primary)]">
                  Weiber
                </span>
              </StudioLink>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close categories menu"
                className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3">
              <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {CATEGORIES.length} Categories · {TOOLS.length} Tools
              </div>
              <div className="space-y-1">
                {CATEGORIES.map((cat) => {
                  const count = getToolsByCategory(cat.id).length;
                  const active = pathname?.startsWith(`/categories/${cat.id}`);
                  return (
                    <StudioLink
                      key={cat.id}
                      href={`/categories/${cat.id}/`}
                      onClick={() => setMobileDrawerOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition ${
                        active
                          ? "bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <div
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                        style={{ color: cat.accentVar }}
                      >
                        <CategoryIcon categoryId={cat.id} className="size-4" />
                      </div>
                      <span className="min-w-0 flex-1 truncate">{cat.name}</span>
                      <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
                        {count}
                      </span>
                    </StudioLink>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-3 text-xs font-medium text-[var(--text-secondary)]">
              <StudioLink
                href="/recent/"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex items-center gap-1.5 hover:text-[var(--text-primary)]"
              >
                <Clock className="size-3.5" />
                Recent ({prefs.recentTools.length})
              </StudioLink>
              <StudioLink
                href="/settings/"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex items-center gap-1.5 hover:text-[var(--text-primary)]"
              >
                <Settings className="size-3.5" />
                Settings
              </StudioLink>
            </div>
          </aside>
        </div>
      )}

      {/* Keyboard Shortcuts Modal (?) */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShortcutsOpen(false);
          }}
        >
          <div
            ref={shortcutsDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            className="glass-floating anim-spotlight w-full max-w-md rounded-2xl p-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Keyboard className="size-4 text-[var(--accent)]" />
                <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--text-primary)]">
                  Keyboard Shortcuts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label="Close shortcuts"
                className="flex size-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                { keys: "Ctrl + K  or  /", desc: "Open Spotlight tool search" },
                { keys: "Ctrl + V", desc: "Quick-drop clipboard file or text on Home" },
                { keys: "?", desc: "Toggle this keyboard shortcuts sheet" },
                { keys: "Esc", desc: "Close dialogs, drawers, or Exit focus mode" },
              ].map((row) => (
                <div
                  key={row.keys}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
                >
                  <span className="text-[var(--text-secondary)]">{row.desc}</span>
                  <kbd className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold text-[var(--text-primary)]">
                    {row.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Spotlight Search Dialog (Ctrl+K or /) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-16 backdrop-blur-xs sm:pt-24"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleCloseSearch();
          }}
        >
          <div
            ref={searchDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Spotlight tool search"
            className="glass-floating anim-spotlight w-full max-w-2xl overflow-hidden rounded-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
              <Search className="size-5 shrink-0 text-[var(--accent)]" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={`Search ${TOOLS.length} tools, file types, or engines…`}
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCloseSearch}
                aria-label="Close search"
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Category filter strip */}
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-2">
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("all");
                  setSelectedIndex(0);
                }}
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  activeCategory === "all"
                    ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                All ({TOOLS.length})
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setSelectedIndex(0);
                  }}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                    activeCategory === cat.id
                      ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                      : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Results */}
            <div className="max-h-96 overflow-y-auto p-2">
              {searchResults.length === 0 ? (
                <div className="py-12 text-center text-sm text-[var(--text-muted)]">
                  No tools matched &ldquo;{query}&rdquo;.
                </div>
              ) : (
                <ul className="space-y-1">
                  {searchResults.map((tool, index) => {
                    const cat = getCategoryById(tool.categoryId);
                    const isPinned = prefs.favorites.includes(tool.slug);
                    const isActive = index === selectedIndex;
                    return (
                      <li key={tool.slug}>
                        <button
                          type="button"
                          onMouseEnter={() => setSelectedIndex(index)}
                          onClick={() => handleSelectTool(tool.slug)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                            isActive
                              ? "bg-[var(--accent-soft)] text-[var(--text-primary)]"
                              : "hover:bg-[var(--bg-elevated)]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                              style={{ color: cat?.accentVar ?? "var(--accent)" }}
                            >
                              <CategoryIcon
                                categoryId={tool.categoryId}
                                className="size-4"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                  {tool.name}
                                </span>
                                {isPinned && (
                                  <Star className="size-3 fill-[var(--amber)] text-[var(--amber)]" />
                                )}
                              </div>
                              <p className="truncate text-xs text-[var(--text-muted)]">
                                {tool.tagline}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--text-muted)] sm:inline-block">
                              {tool.engineTarget}
                            </span>
                            <ArrowRight className="size-3.5 text-[var(--text-muted)]" />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-4 py-2 text-[11px] text-[var(--text-muted)]">
              <span>↑↓ navigate · Enter open · / or Ctrl+K search</span>
              <span>Esc close</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
