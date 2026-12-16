"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle, ArrowRight, ArrowUpRight, CheckCircle2, ChevronDown, Clock,
  Info, Keyboard, Menu, Moon, Search, Settings, Star, Sun, X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useApp } from "@/components/AppContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import { WeiberLogo } from "@/components/WeiberLogo";
import { CATEGORIES, TOOLS, getCategoryById, getToolsByCategory, type CategoryId } from "@/data/catalog";

function Brand() {
  return (
    <StudioLink href="/" className="wb-brand" aria-label="Weiber home">
      <WeiberLogo />weiber
    </StudioLink>
  );
}

export function StudioShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    prefs,
    resolvedTheme,
    toggleTheme,
    searchOpen,
    setSearchOpen,
    toasts,
    dismissToast,
  } = useApp();

  const [exploreOpen, setExploreOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryId | "all">("all");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const exploreRef = useRef<HTMLDivElement | null>(null);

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
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        setExploreOpen(false);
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

    return filtered;
  }, [query, activeCategory, prefs.favorites, prefs.recentTools]);

  useEffect(() => {
    if (searchOpen) searchDialogRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [searchOpen, selectedIndex, activeCategory, query]);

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
    <div className="wb-site">
      <a href="#content" className="wb-skip">Skip to content</a>
      <header className="wb-header">
        <div className="wb-wrap wb-nav">
          <Brand />
          <nav className="wb-links" aria-label="Primary navigation">
            <StudioLink href="/tools/" aria-current={pathname === "/tools/" ? "page" : undefined}>All tools</StudioLink>
            <div className="wb-explore" ref={exploreRef}>
              <button type="button" aria-expanded={exploreOpen} onClick={() => setExploreOpen(!exploreOpen)}>
                Categories <ChevronDown size={15} strokeWidth={2} />
              </button>
              {exploreOpen && (
                <div className="wb-categories-menu">
                  {CATEGORIES.map((cat) => (
                    <StudioLink key={cat.id} href={`/categories/${cat.id}/`} onClick={() => setExploreOpen(false)}>
                      <CategoryIcon categoryId={cat.id} className="size-[18px]" />
                      {cat.name} <small>{getToolsByCategory(cat.id).length}</small>
                    </StudioLink>
                  ))}
                </div>
              )}
            </div>
            <StudioLink href="/workflows/" aria-current={pathname === "/workflows/" ? "page" : undefined}>Workflows</StudioLink>
            <StudioLink href="/recent/" aria-current={pathname === "/recent/" ? "page" : undefined}>Recent</StudioLink>
          </nav>
          <div className="wb-controls">
            <button className="wb-search" type="button" onClick={() => setSearchOpen(true)} aria-label="Search tools" aria-haspopup="dialog">
              <Search size={18} strokeWidth={2} />
              <span>Search tools</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button className="wb-icon" type="button" onClick={toggleTheme}
              aria-label={resolvedTheme === "dark" ? "Use light theme" : "Use dark theme"}>
              {resolvedTheme === "dark" ? <Sun /> : <Moon />}
            </button>
            <StudioLink href="/settings/" className="wb-icon wb-settings" aria-label="Settings"><Settings /></StudioLink>
            <button className="wb-icon wb-mobile" type="button" aria-label="Open menu"
              aria-expanded={mobileDrawerOpen} onClick={() => setMobileDrawerOpen(true)}><Menu /></button>
          </div>
        </div>
      </header>

      <main id="content" key={pathname} className={pathname === "/" ? "wb-home" : "wb-wrap wb-inner"}>
        {children}
      </main>

      <footer className="wb-footer">
        <div className="wb-wrap">
          <Brand />
          <nav aria-label="Footer">
            <StudioLink href="/tools/">All tools</StudioLink>
            <StudioLink href="/workflows/">Workflows</StudioLink>
            <StudioLink href="/recent/">Recent &amp; pinned</StudioLink>
            <StudioLink href="/privacy/">Privacy</StudioLink>
            <StudioLink href="/settings/">Settings</StudioLink>
            <button type="button" onClick={() => setShortcutsOpen(true)}>Shortcuts</button>
            <a href="https://github.com/vladanila/Weiber" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={14} /></a>
          </nav>
        </div>
      </footer>

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 right-4 z-50 flex flex-col items-end gap-2"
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
              <StudioLink className="wb-drawer-all" href="/tools/" onClick={() => setMobileDrawerOpen(false)}>
                All tools <ArrowRight size={16} />
              </StudioLink>
              <StudioLink className="wb-drawer-all" href="/workflows/" onClick={() => setMobileDrawerOpen(false)}>
                Workflows <ArrowRight size={16} />
              </StudioLink>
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
                { keys: "Ctrl + K  or  /", desc: "Open Tool search" },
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
            <div className="max-h-[min(24rem,45dvh)] overflow-y-auto p-2">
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
                          aria-current={isActive}
                          onMouseMove={() => setSelectedIndex(index)}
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
