"use client";

import {
  ArrowUpRight, ChevronRight, CircleHelp, Clock, Copy, LayoutGrid, Link2, Maximize2,
  Minimize2, PanelLeftClose, PanelLeftOpen, Search, SlidersHorizontal, Star, Workflow, X,
} from "lucide-react";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/AppContext";
import { ToolIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import type { CategoryMeta, ToolEntry } from "@/data/catalog";
import { copyToClipboard } from "@/lib/browser";
import { readPrefs, writePrefs } from "@/lib/storage";
import { shortcuts } from "@/lib/toolSearch";
import { TOOL_REGISTRY } from "@/tools/registry";
import { ImageDock, WorkspaceScope } from "./WorkspaceSplit";
import styles from "./ToolWorkbench.module.css";

interface ToolWorkbenchProps {
  tool: ToolEntry;
  category: CategoryMeta;
  relatedTools: ToolEntry[];
}

function ToolList({ title, tools }: { title: string; tools: ToolEntry[] }) {
  if (!tools.length) return null;
  return (
    <section>
      <h2>{title}</h2>
      {tools.map((item) =>
        <StudioLink href={`/tools/${item.slug}/`} key={item.slug}>
          <ToolIcon slug={item.slug} categoryId={item.categoryId} className="size-4" />
          {item.name}
        </StudioLink>
      )}
    </section>
  );
}

function Switcher({ tool, category, relatedTools }: ToolWorkbenchProps) {
  const { prefs } = useApp();
  const { pinned, recent } = shortcuts(prefs);
  const pins = pinned.filter((item) => item.slug !== tool.slug).slice(0, 5);
  const history = recent.filter((item) => item.slug !== tool.slug && !pins.includes(item)).slice(0, 4);
  const shown = new Set([...pins, ...history].map((item) => item.slug));
  return (
    <nav className={styles.rail} aria-label="Switch tools">
      <StudioLink href="/tools/"><LayoutGrid /> All tools <ArrowUpRight /></StudioLink>
      <StudioLink href="/workflows/"><Workflow /> Workflows <ArrowUpRight /></StudioLink>
      <StudioLink href="/recent/"><Clock /> Recent &amp; pinned <ArrowUpRight /></StudioLink>
      <ToolList title="Pinned" tools={pins} />
      <ToolList title="Recently opened" tools={history} />
      <ToolList title={category.name} tools={relatedTools.filter((item) => !shown.has(item.slug))} />
    </nav>
  );
}

export function ToolWorkbench({
  tool,
  category,
  relatedTools,
}: ToolWorkbenchProps) {
  const {
    prefs,
    setSearchOpen,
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
  const [details, setDetails] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const [imageDock, setImageDock] = useState<HTMLDivElement | null>(null);
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    recordToolVisit(tool.slug);
  }, [tool.slug, recordToolVisit]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat ||
          document.querySelector('dialog[open], [role="dialog"]')) return;
      if (event.key === "Escape") setFocusMode(false);
      if (event.key.toLowerCase() !== "f" || event.ctrlKey || event.metaKey || event.altKey ||
          (event.target instanceof HTMLElement && (event.target.isContentEditable ||
          event.target.closest("input, textarea, select, [role=textbox]")))) return;
      event.preventDefault();
      setFocusMode((active) => !active);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isFav = prefs.favorites.includes(tool.slug);
  const RegisteredTool = TOOL_REGISTRY[tool.slug];
  const rail = <Switcher tool={tool} category={category} relatedTools={relatedTools} />;

  function jump(settings = false) {
    const root = surface.current;
    const opener = root?.querySelector<HTMLButtonElement>("[data-open-controls]");
    if (settings && opener) {
      opener.click();
      return;
    }
    const target = settings
      ? root?.querySelector("aside")
      : root?.querySelector<HTMLElement>("[data-image-preview]") ?? root;
    if (!target) return;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }
  async function copy(slug = false) {
    const ok = await copyToClipboard(slug ? tool.slug : window.location.origin + window.location.pathname);
    notify(ok ? (slug ? "Tool ID copied" : "Tool link copied") : "Clipboard unavailable", ok ? "success" : "warn");
  }

  const focusButton = (
    <button type="button" aria-pressed={focusMode} onClick={() => setFocusMode(!focusMode)}>
      {focusMode ? <Minimize2 /> : <Maximize2 />}
      {focusMode ? "Exit focus" : "Focus"}
    </button>
  );

  return (
    <div className={styles.space} data-focus={focusMode} data-collapsed={!!prefs.hideToolRail}>
      <div className={styles.header}>
        <div className={styles.identity}>
          <div className={styles.glyph}><ToolIcon categoryId={category.id} slug={tool.slug} className="size-7" /></div>
          <div>
            <nav aria-label="Breadcrumb">
              <StudioLink href="/tools/">Tools</StudioLink><ChevronRight size={13} />
              <StudioLink href={`/categories/${category.id}/`}>{category.name}</StudioLink>
            </nav>
            <h1>{tool.name}</h1>
          </div>
        </div>
        <div className={styles.actions}>
          {!focusMode && <button className={styles.toggle} aria-expanded={!prefs.hideToolRail}
            onClick={() => {
              if (!writePrefs({ ...readPrefs(), hideToolRail: !prefs.hideToolRail })) {
                notify("Could not save the sidebar layout", "warn");
              }
            }}>
            {prefs.hideToolRail ? <PanelLeftOpen /> : <PanelLeftClose />}
            {prefs.hideToolRail ? "Show tools" : "Hide tools"}
          </button>}
          <button className={styles.switch} aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
            <LayoutGrid /> Switch
          </button>
          <button className="wb-pin" aria-pressed={isFav} onClick={() => toggleFavorite(tool.slug)}>
            <Star fill={isFav ? "currentColor" : "none"} /> {isFav ? "Pinned" : "Pin tool"}
          </button>
          <button onClick={() => void copy()}><Link2 /> Copy link</button>
          <button aria-expanded={details} aria-controls="tool-info" onClick={() => setDetails(!details)}>
            <CircleHelp /> Info
          </button>
          {focusButton}
        </div>
      </div>
      <div id="tool-info" className={styles.info} hidden={!details}>
        <p>{tool.description}</p>
        <p>{tool.capabilities.join(" · ")}</p>
        <div>
          <span>{tool.engineTarget}</span>
          <button onClick={() => void copy(true)}><Copy size={14} /> {tool.slug}</button>
        </div>
      </div>
      <div className={styles.layout}>
        <div className={styles.sidebar}>{rail}</div>
        <div className={styles.work}>
          <div ref={surface} className={styles.surface}>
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
                <WorkspaceScope.Provider value={tool.slug}>
                  <ImageDock.Provider value={imageDock}>
                    <RegisteredTool
                      tool={tool}
                      category={category}
                      stagedInput={incoming}
                      onClearStagedInput={clearIncoming}
                      onRecordFile={recordRecentFile}
                      notify={notify}
                    />
                  </ImageDock.Provider>
                </WorkspaceScope.Provider>
              </Suspense>
            ) : (
              <div className="studio-card rounded-3xl p-8 text-center text-sm text-[var(--text-muted)]">
                Workbench module &ldquo;{tool.slug}&rdquo; is unavailable in this build.
              </div>
            )}
          </div>
          <div className={styles.status}>
            <span>Processed in your browser</span>
            <StudioLink href={`/categories/${category.id}/`}>More in {category.name} <ArrowUpRight size={15} /></StudioLink>
          </div>
        </div>
      </div>
      <dialog className={styles.drawer} ref={drawer} aria-label="Tool switcher"
        onClick={(event) => {
          if (event.target === event.currentTarget || (event.target as Element).closest("a")) drawer.current?.close();
        }}>
        <div>
          <div className={styles.drawerHead}>
            <strong>Switch tools</strong>
            <button aria-label="Close tool switcher" onClick={() => drawer.current?.close()}><X size={20} /></button>
          </div>
          {rail}
        </div>
      </dialog>
      <nav aria-label="Workspace actions" className={`wb-bottom ${styles.dock}`}>
        <button onClick={() => jump()}><PanelLeftOpen />Editor</button>
        <button className={styles.adjust} onClick={() => jump(true)}><SlidersHorizontal />Controls</button>
        <button aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}><LayoutGrid />Switch</button>
        <button aria-haspopup="dialog" onClick={() => setSearchOpen(true)}><Search />Search</button>
        {focusButton}
        <div ref={setImageDock} style={{ display: "contents" }} />
      </nav>
    </div>
  );
}
