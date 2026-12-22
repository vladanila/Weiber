"use client";

import { menuOrigin, wipeTheme } from "@/components/MotionControls";

import { usePathname } from "next/navigation";
import {
  AlertTriangle, ArrowRight, ArrowUpRight, ChevronDown, Clock,
  House, Info, Keyboard, LayoutGrid, Menu, Moon, Search, Settings, Sun, Workflow, X,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "@/components/AppContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import { DesktopStatus } from "./Desktop";
import { ToolSearch } from "@/components/ToolSearch";
import { WeiberLogo } from "@/components/WeiberLogo";
import { CATEGORIES, TOOLS, getToolsByCategory } from "@/data/catalog";

function Brand() {
  return (
    <StudioLink href="/" className="wb-brand" aria-label="Weiber home">
      <WeiberLogo />weiber
    </StudioLink>
  );
}

function ShortcutDisplay() {
  const [combo, setCombo] = useState("");
  useEffect(() => {
    const show = (e: KeyboardEvent) => {
      if (e.isComposing || e.repeat || e.key === "Escape") return;
      const keys = [e.ctrlKey && "Ctrl", e.metaKey && "⌘", e.altKey && "Alt", e.shiftKey && "Shift"];
      if (!["Meta", "Control", "Alt", "Shift"].includes(e.key))
        keys.push(e.key === " " ? "Space" : e.key.length === 1 ? e.key.toUpperCase() : e.key);
      setCombo(keys.filter(Boolean).join(" + "));
    };
    window.addEventListener("keydown", show);
    return () => window.removeEventListener("keydown", show);
  }, []);
  return <div className="wb-key-display" aria-live="polite">{combo || "Press a key to see it here"}</div>;
}

export function StudioShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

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
  const exploreRef = useRef<HTMLDivElement | null>(null);

  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const shortcutsDialogRef = useRef<HTMLDivElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const root = exploreRef.current;
    const menu = root?.querySelector<HTMLElement>(".wb-categories-menu");
    if (menu && root) menuOrigin(menu, root.querySelector("button"));
    if (drawerRef.current) menuOrigin(drawerRef.current, mobileTrigger.current);
  }, [exploreOpen, mobileDrawerOpen]);

  useEffect(() => {
    const dialog = shortcutsOpen ? shortcutsDialogRef.current
      : mobileDrawerOpen ? drawerRef.current : null;
    if (!dialog) return;
    const opener = document.activeElement;
    const controls = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'a[href], button:enabled, input:enabled, [tabindex="0"]'
    )).filter((element) => element.getClientRects().length > 0);
    controls()[0]?.focus();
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
  }, [shortcutsOpen, mobileDrawerOpen]);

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
        if (exploreRef.current?.contains(document.activeElement)) exploreRef.current.querySelector("button")?.focus();
        setExploreOpen(false);
        setMobileDrawerOpen(false);
        setShortcutsOpen(false);
        setSearchOpen(false);
        return;
      }
      if (!mobileDrawerOpen && e.key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) {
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
  }, [mobileDrawerOpen, setSearchOpen]);

  const inTool = pathname.startsWith("/tools/") && pathname !== "/tools/";
  return (
    <div className="wb-site">
      <a href="#content" className="wb-skip">Skip to content</a>
      <DesktopStatus />
      <header className="wb-header">
        <div className="wb-wrap wb-nav">
          <Brand />
          <nav className="wb-links" aria-label="Primary navigation">
            <StudioLink href="/tools/" aria-current={pathname === "/tools/" ? "page" : undefined}>All tools</StudioLink>
            <div className="wb-explore" ref={exploreRef}>
              <button type="button" aria-current={pathname.startsWith("/categories/") ? "true" : undefined} aria-expanded={exploreOpen} onClick={() => setExploreOpen(!exploreOpen)}>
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
            <StudioLink href="/downloads/" aria-current={pathname === "/downloads/" ? "page" : undefined}>Downloads</StudioLink>
            <StudioLink href="/recent/" aria-current={pathname === "/recent/" ? "page" : undefined}>Recent</StudioLink>
          </nav>
          <div className="wb-controls">
            <button className="wb-search" type="button" onClick={() => setSearchOpen(true)} aria-label="Search tools" aria-haspopup="dialog">
              <Search size={18} strokeWidth={2} />
              <span>Search tools</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button className="wb-icon wb-theme-toggle" type="button" onClick={event => wipeTheme(event.currentTarget, toggleTheme)}
              aria-label={resolvedTheme === "dark" ? "Use light theme" : "Use dark theme"}>
              {resolvedTheme === "dark" ? <Sun /> : <Moon />}
            </button>
            <StudioLink href="/settings/" className="wb-icon wb-settings" aria-current={pathname === "/settings/" ? "page" : undefined} aria-label="Settings"><Settings /></StudioLink>
            <button ref={mobileTrigger} className="wb-icon wb-mobile" type="button" aria-label="Open menu"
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
            <StudioLink href="/downloads/">Downloads</StudioLink>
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
        className="wb-notices pointer-events-none fixed bottom-5 right-4 z-50 flex flex-col items-end gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id} data-tone={toast.tone} data-download={/download|exported/i.test(toast.message) && toast.tone === "success" || undefined}
            className="glass-floating anim-spotlight pointer-events-auto flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]"
          >
            {toast.tone === "success" ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                className="size-[18px] shrink-0">
                <circle cx="12" cy="12" r="9.5" />
                <path className="wb-success-mark" d="m7.5 12 3 3 6-6" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
              </svg>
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
          className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile categories"
            className="wb-origin anim-drawer flex h-full w-80 max-w-[85vw] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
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
              <StudioLink className="wb-drawer-all" href="/downloads/" onClick={() => setMobileDrawerOpen(false)}>
                Downloads <ArrowRight size={16} />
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
            className="glass-floating anim-spotlight w-full max-w-md max-h-[88dvh] overflow-auto rounded-2xl p-5"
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
            <ShortcutDisplay />
            <div className="space-y-2 text-xs">
              {[
                { keys: "Ctrl/⌘ + K or /", desc: "Search for tools" },
                { keys: "Alt + P", desc: "Pin the selected search result" },
                { keys: ">", desc: "Show actions in search" },
                { keys: "Alt + ← / →", desc: "Reorder a focused tool tab" },
                { keys: "Ctrl/⌘ + Enter", desc: "Open a search result in another tab" },
                { keys: "Ctrl/⌘ + S", desc: "Save a draft when recovery is enabled" },
                { keys: "F", desc: "Toggle tool focus" },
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

      {searchOpen && <ToolSearch />}
      {!inTool && (
        <nav aria-label="Mobile navigation" className="wb-bottom">
          <StudioLink href="/" aria-current={pathname === "/" ? "page" : undefined}><House />Home</StudioLink>
          <StudioLink href="/tools/" aria-current={pathname === "/tools/" || pathname.startsWith("/categories/") ? "page" : undefined}><LayoutGrid />Tools</StudioLink>
          <button aria-haspopup="dialog" onClick={() => setSearchOpen(true)}><Search />Search</button>
          <StudioLink href="/workflows/" aria-current={pathname === "/workflows/" ? "page" : undefined}><Workflow />Workflows</StudioLink>
          <StudioLink href="/recent/" aria-current={pathname === "/recent/" ? "page" : undefined}><Clock />Recent</StudioLink>
        </nav>
      )}
    </div>
  );
}
