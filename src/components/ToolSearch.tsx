"use client";

import { ArrowRight, ArrowUpRight, Search, Star, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/AppContext";
import { ToolIcon } from "@/components/CategoryIcon";
import { CATEGORIES, TOOLS } from "@/data/catalog";
import { searchTools, shortcuts } from "@/lib/toolSearch";
import styles from "./ToolSearch.module.css";

export function ToolSearch() {
  const { prefs, setSearchOpen } = useApp();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("all");
  const [index, setIndex] = useState(0);
  const results = useMemo(() => {
    const pool = scope === "pinned" || scope === "recent" ? shortcuts(prefs)[scope]
      : scope === "all" ? TOOLS : TOOLS.filter((tool) => tool.categoryId === scope);
    return searchTools(query, pool, scope === "all" ? prefs : undefined);
  }, [query, scope, prefs]);
  const current = Math.min(index, results.length - 1);
  const active = results[current];

  useLayoutEffect(() => {
    const el = dialog.current!;
    const viewport = window.visualViewport;
    const resize = () => el.style.setProperty("--visible", (viewport?.height ?? window.innerHeight) + "px");
    resize();
    viewport?.addEventListener("resize", resize);
    el.showModal();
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
    if (newTab) {
      const base = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
      window.open(`${base}/tools/${slug}/`, "_blank", "noopener,noreferrer");
      setSearchOpen(false);
      return;
    }
    setSearchOpen(false);
    router.push(`/tools/${slug}/`);
  }
  function change(text: string) {
    setIndex(0);
    setQuery(text);
    input.current?.focus();
  }

  return (
    <dialog ref={dialog} role="dialog" aria-label="Spotlight tool search" className={styles.dialog}
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
          event.preventDefault();
          event.stopPropagation();
          setSearchOpen(false);
        }
      }}
      onCancel={() => setSearchOpen(false)}
      onClick={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
      <div className={styles.body}>
        <div className={styles.query}>
          <Search size={22} />
          <input ref={input} role="combobox" aria-label="Find a tool" autoComplete="off"
            aria-controls="tool-options" aria-expanded="true" aria-autocomplete="list"
            aria-activedescendant={active ? "result-" + active.slug : undefined}
            placeholder="Search by tool, task or file type" maxLength={240}
            value={query} onChange={(event) => change(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || !active) return;
              if (event.key === "Enter") {
                event.preventDefault();
                open(active.slug, event.ctrlKey || event.metaKey);
              } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                setIndex((current + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
              }
            }} />
          {query && <button onClick={() => change("")}>Clear</button>}
          <button aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={19} /></button>
        </div>
        <div className={styles.scope}>
          <select value={scope} aria-label="Search within" onChange={(event) => {
            setScope(event.target.value);
            setIndex(0);
            input.current?.focus();
          }}>
            <option value="all">All tools</option>
            <option value="pinned">Pinned</option>
            {prefs.rememberRecents && <option value="recent">Recent</option>}
            <optgroup label="Categories">
              {CATEGORIES.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </optgroup>
          </select>
          <span role="status">{results.length} {results.length === 1 ? "tool" : "tools"}</span>
        </div>
        {!query && scope === "all" &&
          <div className={styles.examples} aria-label="Example searches">
            {["Shrink photos", "Merge PDFs", "CSV to JSON"].map((example) =>
              <button key={example} onClick={() => change(example)}>{example} <ArrowUpRight size={14} /></button>)}
          </div>}
        <ul id="tool-options" role="listbox" aria-label="Matching tools" className={styles.results}>
          {results.map((tool, i) => (
            <li id={"result-" + tool.slug} key={tool.slug} role="option" aria-selected={i === current}
              onMouseDown={(event) => event.preventDefault()} onClick={(event) => open(tool.slug, event.ctrlKey || event.metaKey)}>
              <ToolIcon slug={tool.slug} categoryId={tool.categoryId} className="size-5" />
              <div><strong>{tool.name}
                {prefs.favorites.includes(tool.slug) && <Star aria-label="Pinned" size={13} fill="currentColor" />}
              </strong><p>{tool.tagline}</p></div>
              <ArrowRight size={17} />
            </li>
          ))}
        </ul>
        {!results.length && <div className={styles.empty}>
          <strong>{query ? "No matching tools" : "No tools here yet"}</strong>
          <button onClick={() => { setScope("all"); change(scope === "all" ? "" : query); }}>
            {scope === "all" ? "Clear search" : "Search all tools"}
          </button>
        </div>}
        <footer>↑ ↓ Navigate <span>Enter to open</span> Ctrl/⌘ + Enter for new tab</footer>
      </div>
    </dialog>
  );
}
