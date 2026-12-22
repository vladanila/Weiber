"use client";

import { menuOrigin } from "@/components/MotionControls";

import {
  Check, Plus, Columns2, ArrowUpRight, ChevronRight, CircleHelp, Clock, Copy, LayoutGrid, Link2, Maximize2,
  Minimize2, PanelLeftClose, PanelLeftOpen, Search, SlidersHorizontal, Star, Workflow, X,
} from "lucide-react";
import { Activity, Suspense, useEffectEvent, useCallback, useEffect, useRef, useState } from "react";
import { ToolChunkFallback } from "./ToolChunkFallback";
import { useApp } from "@/components/AppContext";
import { emptyArtwork } from "@/lib/emptyArtwork";
import { ToolIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import { ToolSearch } from "./ToolSearch";
import { getToolsByCategory, getCategoryById, getToolBySlug, type CategoryMeta, type ToolEntry } from "@/data/catalog";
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
        <StudioLink title={item.name} aria-label={item.name} href={`/tools/${item.slug}/`} key={item.slug}>
          <ToolIcon slug={item.slug} categoryId={item.categoryId} className="size-4" />
          <span>{item.name}</span>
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
      <StudioLink href="/tools/" title="All tools" aria-label="All tools"><LayoutGrid /> <span>All tools</span> <ArrowUpRight /></StudioLink>
      <StudioLink href="/workflows/" title="Workflows" aria-label="Workflows"><Workflow /> <span>Workflows</span> <ArrowUpRight /></StudioLink>
      <StudioLink href="/recent/" title="Recent & pinned" aria-label="Recent & pinned"><Clock /> <span>Recent &amp; pinned</span> <ArrowUpRight /></StudioLink>
      <ToolList title="Pinned" tools={pins} />
      <ToolList title="Recently opened" tools={history} />
      <ToolList title={category.name} tools={relatedTools.filter((item) => !shown.has(item.slug))} />
    </nav>
  );
}

export function ToolWorkbench(props: ToolWorkbenchProps) {
  return <Workspace key={props.tool.slug} {...props} />;
}

// The page URL anchors this session. Only tool metadata is shared between panes.
function Workspace(props: ToolWorkbenchProps) {
  const root = props.tool.slug;
  const [tabs, setTabs] = useState([root]);
  const [active, setActive] = useState(root);
  const [second, setSecond] = useState("");
  const [picking, setPicking] = useState(false);
  const [changed, setChanged] = useState<string[]>([]);
  const drag = useRef("");
  const { stagedInput } = useApp();
  const dirty = changed.length > 0 || stagedInput?.targetSlug === root;

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function leaving(event: MouseEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          event.button !== 0 || !(event.target instanceof Element)) return;
      const link = event.target.closest("a");
      if (!link || link.hasAttribute("download") || link.target === "_blank" || link.origin !== location.origin ||
          link.pathname === location.pathname) return;
      if (!confirm("Leave this workspace? Changes in open tools may be lost.")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leaving, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", leaving, true);
    };
  }, [dirty]);

  function select(slug: string) {
    setActive(slug);
    setSecond("");
  }
  function close(slug: string) {
    if (changed.includes(slug) && !confirm("Close this tool and discard local changes?")) return;
    setChanged(items => items.filter(id => id !== slug));
    setTabs(items => items.filter(id => id !== slug));
    if (active === slug) select(second || root);
    if (second === slug) setSecond("");
  }
  function move(source: string, target: string) {
    if (!tabs.includes(source) || source === target) return;
    const next = tabs.filter(id => id !== source);
    next.splice(tabs.indexOf(target), 0, source);
    setTabs(next);
  }
  const add = tabs.length < 6 && <button className={styles.add} aria-haspopup="dialog" onClick={() => setPicking(true)}>
    <Plus size={16} /> New tab
  </button>;
  return <>
    {picking && <ToolSearch onDismiss={() => setPicking(false)} onPick={slug => {
      if (!tabs.includes(slug)) setTabs([...tabs, slug]);
      select(slug);
    }} />}
    {tabs.length > 1 && <nav className={styles.tabs} aria-label="Workspace tabs">
      {tabs.map(slug => {
        const name = getToolBySlug(slug)!.name;
        return <div key={slug} draggable onDragStart={e => {
          drag.current = slug;
          e.dataTransfer.setData("text/plain", slug);
        }} onDragEnd={() => { drag.current = ""; }}
          onDragOver={e => { if (drag.current) e.preventDefault(); }}
          onDrop={e => {
            if (!drag.current) return;
            e.preventDefault();
            move(drag.current, slug);
          }}>
          <button aria-pressed={active === slug || second === slug}
            title="Drag or use Alt + arrow keys to reorder" onKeyDown={e => {
              if (!e.altKey || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
              e.preventDefault();
              const target = tabs[tabs.indexOf(slug) + (e.key === "ArrowLeft" ? -1 : 1)];
              if (target) move(slug, target);
            }} onClick={() => select(slug)}>
            {changed.includes(slug) && <span aria-label="Modified">●</span>}{name}
          </button>
          {slug !== root && <button aria-label={"Close " + name} onClick={() => close(slug)}><X size={15}/></button>}
        </div>;
      })}
      {add}
      <button aria-pressed={!!second} onClick={() => setSecond(second ? "" : tabs.find(id => id !== active)!)}>
        <Columns2 size={16}/>{second ? "Single view" : "Split view"}
      </button>
    </nav>}
    <div className={second ? styles.pair : undefined} data-workspace-changed={dirty || undefined}>
      {tabs.map(slug => {
        const tool = getToolBySlug(slug)!;
        const visible = slug === active || slug === second;
        const pane = slug === root ? props : { tool, category: getCategoryById(tool.categoryId)!,
          relatedTools: getToolsByCategory(tool.categoryId).filter(t => t.slug !== slug) };
        function mark() {
          if (!changed.includes(slug)) setChanged(ids => ids.includes(slug) ? ids : [...ids, slug]);
        }
        return <Activity key={slug} mode={visible ? "visible" : "hidden"}>
          <ToolPane {...pane} mark={mark} split={!!second} primary={slug === active}
            extra={tabs.length === 1 ? add : null} />
        </Activity>;
      })}
    </div>
  </>;
}

function ToolPane({
  tool,
  category,
  relatedTools, primary, split, extra, mark,
}: ToolWorkbenchProps & { primary: boolean; split: boolean; extra: React.ReactNode; mark: () => void }) {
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
  const markIncoming = useEffectEvent(mark);
  const clearIncoming = useCallback(() => setIncoming(null), []);
  const [dragging, setDragging] = useState(false);
  const [readFailed, setReadFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const textFile = incoming?.mode === "file" && [
    "json-formatter", "json-to-ts", "yaml-json", "json-flatten", "jsonpath-tester", "word-counter",
    "text-transform", "text-replace", "text-compare", "svg-optimizer", "svg-to-png",
  ].includes(tool.slug) ? incoming.file : undefined;

  useEffect(() => {
    if (!incoming) return;
    markIncoming();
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
  function openSwitcher(trigger: HTMLElement) {
    if (!drawer.current) return;
    drawer.current.showModal();
    menuOrigin(drawer.current, trigger);
  }
  const [imageDock, setImageDock] = useState<HTMLDivElement | null>(null);
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    recordToolVisit(tool.slug);
  }, [tool.slug, recordToolVisit]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!primary || split || event.defaultPrevented || event.isComposing || event.repeat ||
          document.querySelector('dialog[open], [role="dialog"]')) return;
      if (event.key === "Escape" && focusMode) {
        setFocusMode(false);
        return;
      }
      if (event.key.toLowerCase() !== "f" || event.ctrlKey || event.metaKey || event.altKey ||
          (event.target instanceof HTMLElement && (event.target.isContentEditable ||
          event.target.closest("input, textarea, select, [role=textbox]")))) return;
      event.preventDefault();
      setFocusMode((active) => !active);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [primary, split, focusMode]);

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
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 1700);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  async function copy(slug = false) {
    const ok = await copyToClipboard(slug ? tool.slug : window.location.origin + (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/tools/" + tool.slug + "/");
    if (ok && !slug) setCopied(true);
    notify(ok ? (slug ? "Tool ID copied" : "Tool link copied") : "Clipboard unavailable", ok ? "success" : "warn");
  }

  function toggleFocus() {
    if (!focusMode && document.fullscreenEnabled) {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
    setFocusMode(!focusMode);
  }
  useEffect(() => {
    if (!focusMode || split) return;
    const sync = () => { if (!document.fullscreenElement) setFocusMode(false); };
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      if (document.fullscreenElement === document.documentElement) void document.exitFullscreen().catch(() => {});
    };
  }, [focusMode, split]);
  const focusButton = split ? null : (
    <button type="button" aria-pressed={focusMode} onClick={toggleFocus}>
      {focusMode ? <Minimize2 /> : <Maximize2 />}
      {focusMode ? "Exit focus" : "Focus"}
    </button>
  );

  return (
    <div className={styles.space} data-split={split} data-focus={primary && !split && focusMode} data-collapsed={split || !!prefs.hideToolRail}>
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
          {extra}
          {!split && !focusMode && <button className={styles.toggle} aria-expanded={!prefs.hideToolRail}
            onClick={() => {
              if (!writePrefs({ ...readPrefs(), hideToolRail: !prefs.hideToolRail })) {
                notify("Could not save the sidebar layout", "warn");
              }
            }}>
            {prefs.hideToolRail ? <PanelLeftOpen /> : <PanelLeftClose />}
            {prefs.hideToolRail ? "Expand tools" : "Collapse tools"}
          </button>}
          <button className={styles.switch} aria-haspopup="dialog" onClick={event => openSwitcher(event.currentTarget)}>
            <LayoutGrid /> Switch
          </button>
          <button aria-label={isFav ? "Pinned" : "Pin tool"} data-hint={isFav ? "Unpin tool" : "Pin tool"} className="wb-pin" aria-pressed={isFav} onClick={() => toggleFavorite(tool.slug)}>
            <Star fill={isFav ? "currentColor" : "none"} /> <span>{isFav ? "Pinned" : "Pin tool"}</span>
          </button>
          <button data-hint={copied ? "Link copied" : "Copy link"} aria-label="Copy link" onClick={() => void copy()}>
            {copied ? <Check className="wb-copied" /> : <Link2 />}<span>Copy link</span>
          </button>
          <button data-hint="Tool information" aria-label="Info" aria-expanded={details} aria-controls={"tool-info-" + tool.slug} onClick={() => setDetails(!details)}>
            <CircleHelp /><span>Info</span>
          </button>
          {focusButton}
        </div>
      </div>
      <div id={"tool-info-" + tool.slug} className={styles.info} hidden={!details}>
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
          <div ref={surface} className={styles.surface} data-editor={tool.slug}
            style={{ "--drop-art": emptyArtwork(category.id) } as React.CSSProperties}
            data-file-drag={dragging || undefined}
            onDragEnterCapture={event => {
              if (event.dataTransfer.types.includes("Files")) setDragging(true);
            }}
            onDragLeaveCapture={event => {
              if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false);
            }}
            onClickCapture={event => {
              if (event.target instanceof Element && event.target.closest(".wb-stepper button,.wb-formats button")) mark();
            }}
            onChangeCapture={mark} onDropCapture={() => { setDragging(false); mark(); }}
            onPasteCapture={mark} onInputCapture={mark}>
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
              <Suspense fallback={<ToolChunkFallback />}>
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
      <dialog className={styles.drawer + " wb-origin"} ref={drawer} aria-label="Tool switcher"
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
        <button aria-haspopup="dialog" onClick={event => openSwitcher(event.currentTarget)}><LayoutGrid />Switch</button>
        <button aria-haspopup="dialog" onClick={() => setSearchOpen(true)}><Search />Search</button>
        {focusButton}
        <div ref={setImageDock} style={{ display: "contents" }} />
      </nav>
    </div>
  );
}
