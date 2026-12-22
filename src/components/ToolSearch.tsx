"use client";

import { menuOrigin } from "@/components/MotionControls";

import { ArrowRight, ArrowUpRight, Search, Terminal, Star, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/AppContext";
import { ToolIllustration } from "./ToolPreviewArt";
import { ToolIcon } from "@/components/CategoryIcon";
import { readPrefs, writePrefs } from "@/lib/storage";
import { CATEGORIES, getCategoryById, getToolBySlug, TOOLS } from "@/data/catalog";
import { commands, frequentTools, searchCommands, searchTools, shortcuts } from "@/lib/toolSearch";
import styles from "./ToolSearch.module.css";

export function ToolSearch({ onPick, onDismiss }: {
  onPick?: (slug: string) => void;
  onDismiss?: () => void;
} = {}) {
  const { prefs, toggleFavorite, setTheme, toggleTheme, setSearchOpen } = useApp();
  const dismiss = onDismiss ?? (() => setSearchOpen(false));
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("all");
  const [index, setIndex] = useState(0);
  const results = useMemo(() => {
    if (!onPick && (scope === "commands" || query.startsWith(">"))) return searchCommands(query);
    const pool = scope === "frequent" ? frequentTools(prefs) : scope === "pinned" || scope === "recent" ? shortcuts(prefs)[scope]
      : scope === "all" ? TOOLS : TOOLS.filter((tool) => tool.categoryId === scope);
    const tools = searchTools(query, pool, scope === "all" ? prefs : undefined);
    if (onPick || scope !== "all" || !query.trim()) return tools;
    const actions = searchCommands(query);
    return tools.length && !/^(open|toggle|switch|go|browse|settings|theme|dark|light)\b/i.test(query)
      ? [...tools, ...actions] : [...actions, ...tools];
  }, [query, scope, prefs, onPick]);
  const [selected, setSelected] = useState("");
  const selection = selected ? results.findIndex(item => item.slug === selected) : -1;
  const current = selection < 0 ? Math.min(index, results.length - 1) : selection;
  function pinSelection(slug: string) {
    setSelected(slug);
    toggleFavorite(slug);
  }
  function move(next: number) {
    setSelected("");
    setIndex(next);
  }
  const active = results[current];
  const toolPreview = active && !("href" in active) ? active : null;
  const pinned = toolPreview && prefs.favorites.includes(toolPreview.slug);

  useLayoutEffect(() => {
    const el = dialog.current!;
    const viewport = window.visualViewport;
    const resize = () => el.style.setProperty("--visible", (viewport?.height ?? window.innerHeight) + "px");
    resize();
    viewport?.addEventListener("resize", resize);
    const opener = document.activeElement;
    el.showModal();
    menuOrigin(el, opener);
    input.current?.focus();
    return () => {
      viewport?.removeEventListener("resize", resize);
      el.close();
    };
  }, []);
  useEffect(() => {
    dialog.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, query, scope]);

  function open(slug: string, newTab = false) {
    const action = commands.find(item => item.slug === slug);
    dismiss();
    if (action?.slug === ">theme") {
      if (/\bdark\b/i.test(query)) return setTheme("dark");
      if (/\blight\b/i.test(query)) return setTheme("light");
      return toggleTheme();
    }
    if (!onPick && !newTab && document.querySelector("[data-workspace-changed]") &&
        !confirm("Leave this workspace? Changes in open tools may be lost.")) return;
    const href = action?.href ?? "/tools/" + slug + "/";
    const saved = readPrefs();
    if (!action && query.trim() && saved.rememberRecents) {
      const searchedTools = [...new Set([slug, ...(saved.searchedTools ?? [])])].slice(0, 4);
      writePrefs({ ...saved, searchedTools });
    }
    if (newTab) {
      const base = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
      window.open(base + href, "_blank", "noopener,noreferrer");
    } else if (onPick) onPick(slug);
    else router.push(href);
  }
  function change(text: string) {
    move(0);
    setQuery(text);
    input.current?.focus();
  }

  return (
    <dialog ref={dialog} role="dialog" aria-label="Spotlight tool search" className={styles.dialog + " wb-origin"}
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
          event.preventDefault();
          event.stopPropagation();
          dismiss();
        }
      }}
      onCancel={dismiss}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
      <div className={styles.body}>
        <div className={styles.query}>
          <Search size={22} />
          <input ref={input} role="combobox" aria-label="Find a tool" autoComplete="off"
            aria-controls="tool-options" aria-expanded="true" aria-autocomplete="list"
            aria-activedescendant={active ? "result-" + active.slug : undefined}
            placeholder={onPick ? "Search for a tool to open here" : "Search tools or type > for actions"} maxLength={240}
            value={query} onChange={(event) => change(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || !active) return;
              if (event.altKey && event.key.toLowerCase() === "p" && toolPreview) {
                event.preventDefault();
                pinSelection(toolPreview.slug);
              } else if (event.key === "PageDown" || event.key === "PageUp") {
                event.preventDefault();
                move(Math.max(0, Math.min(results.length - 1, current + (event.key === "PageDown" ? 6 : -6))));
              } else if (event.key === "Enter") {
                event.preventDefault();
                open(active.slug, event.ctrlKey || event.metaKey);
              } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                move((current + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
              }
            }} />
          {query && <button onClick={() => change("")}>Clear</button>}
          <button aria-label="Close search" onClick={dismiss}><X size={19} /></button>
        </div>
        <div className={styles.scope}>
          <select value={scope} aria-label="Search within" onChange={(event) => {
            setScope(event.target.value);
            move(0);
            input.current?.focus();
          }}>
            <option value="all">All tools</option>
            {!onPick && <option value="commands">Actions</option>}
            {prefs.rememberRecents && <option value="frequent">Frequent</option>}
            <option value="pinned">Pinned</option>
            {prefs.rememberRecents && <option value="recent">Recent</option>}
            <optgroup label="Categories">
              {CATEGORIES.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </optgroup>
          </select>
          <span role="status">{results.length} {results.length === 1 ? "result" : "results"}</span>
        </div>
        {!query && scope === "all" &&
          <div className={styles.examples} aria-label="Example searches">
            {!onPick && <button onClick={() => change(">")}>Actions ↗</button>}
            {prefs.rememberRecents && prefs.searchedTools?.length ?
              prefs.searchedTools.map(slug => {
                const item = getToolBySlug(slug);
                return item && <button key={slug} title="Recently searched" onClick={() => open(slug)}>{item.name} ↗</button>;
              }) : <>
              <button onClick={() => change("Shrink photos")}>Shrink photos <ArrowUpRight size={14} /></button>
              <button onClick={() => change("PDF to Word")}>PDF to Word <ArrowUpRight size={14} /></button>
            </>}
          </div>}
        <div className={styles.matches}>
        <ul id="tool-options" role="listbox" aria-label="Matching tools" className={styles.results}>
          {results.map((tool, i) => (
            <li id={"result-" + tool.slug} key={tool.slug} role="option" aria-selected={i === current}
              onPointerMove={event => {
                if (event.pointerType === "mouse" && (event.movementX || event.movementY) && i !== current) move(i);
              }}
              data-kind={"href" in tool ? undefined : tool.categoryId}
              onMouseDown={(event) => event.preventDefault()} onClick={(event) => open(tool.slug, event.ctrlKey || event.metaKey)}>
              {"href" in tool ? <Terminal size={20} /> :
                <ToolIcon slug={tool.slug} categoryId={tool.categoryId} className="size-5" />}
              <div><strong>{tool.name}
                {prefs.favorites.includes(tool.slug) && <Star aria-label="Pinned" size={13} fill="currentColor" />}
              </strong><p>{tool.tagline}</p></div>
              <ArrowRight size={17} />
            </li>
          ))}
        </ul>
        {toolPreview && <aside className={styles.preview} aria-label="Selected tool">
          <ToolIllustration tool={toolPreview} />
          <small>{getCategoryById(toolPreview.categoryId)?.name}</small>
          <h2>{toolPreview.name}</h2>
          <p>{toolPreview.description}</p>
          {toolPreview.accepts.length > 0 && <p>Input · {toolPreview.accepts.join(" / ")}</p>}
          {toolPreview.formatBadge && <p>{toolPreview.formatBadge}</p>}
          <div>
            <button onClick={() => open(toolPreview.slug)}>Open <kbd>↵</kbd></button>
            <button aria-pressed={!!pinned} aria-keyshortcuts="Alt+P" onClick={() => pinSelection(toolPreview.slug)}>
              <Star size={15} fill={pinned ? "currentColor" : "none"}/>{pinned ? "Pinned" : "Pin"} <kbd>Alt P</kbd>
            </button>
          </div>
        </aside>}
        {active && "href" in active && <aside className={styles.preview}>
          <Terminal size={28}/><h2>{active.name}</h2><p>{active.tagline}</p>
          <div><button onClick={() => open(active.slug)}>Run <kbd>↵</kbd></button></div>
        </aside>}
        </div>
        {!results.length && <div className={styles.empty}>
          <strong>{query ? "No matching tools" : "No tools here yet"}</strong>
          <button onClick={() => { setScope("all"); change(scope === "all" || query.startsWith(">") ? "" : query); }}>
            {scope === "all" ? "Clear search" : "Search all tools"}
          </button>
        </div>}
        <footer>
          <span><kbd>↑</kbd> <kbd>↓</kbd> Move</span>
          <span><kbd>Enter</kbd> Open</span>
          {active?.slug !== ">theme" && <span><kbd>Ctrl / ⌘</kbd> <kbd>Enter</kbd> Browser tab</span>}
          <span><kbd>Esc</kbd> Close</span>
        </footer>
      </div>
    </dialog>
  );
}
