"use client";

import { useState } from "react";
import { ArrowUpRight, ChevronDown, Search, Star } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { ToolIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import { ToolIllustration } from "./ToolPreviewArt";
import type { ToolEntry } from "@/data/catalog";

export function ToolFilter({ value, onChange, label }: {
  value: string;
  onChange: (text: string) => void;
  label: string;
}) {
  return (
    <label className="wb-filter">
      <Search size={19} aria-hidden="true" />
      <input type="search" placeholder={label} aria-label={label}
        value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function TryText({ slug }: { slug: string }) {
  const [sample, setSample] = useState("Everyday tools");
  if (!["word-counter", "text-transform", "text-replace"].includes(slug)) return null;
  const words = sample.trim() ? sample.trim().split(/\s+/).length : 0;
  const result = slug === "word-counter" ? words + (words === 1 ? " word" : " words")
    : slug === "text-transform" ? sample.toUpperCase() : sample.replaceAll("tools", "ideas");
  return <label className="wb-try">{slug === "text-replace" ? "Replace “tools” with “ideas”" : "Try it here"}
    <input value={sample} maxLength={120} onChange={e => setSample(e.target.value)} />
    <output>{result}</output>
  </label>;
}

export function ToolGrid({ tools }: { tools: ToolEntry[] }) {
  const { prefs, toggleFavorite } = useApp();

  return (
    <ul className="wb-tool-grid" data-list={prefs.listView || undefined}>
      {tools.map((tool) => {
        const pinned = prefs.favorites.includes(tool.slug);
        const recent = prefs.rememberRecents && prefs.recentTools.some(item => item.slug === tool.slug);
        return (
          <li key={tool.slug} data-kind={tool.categoryId}>
            <StudioLink href={`/tools/${tool.slug}/`} aria-label={`Open ${tool.name}`}>
              {!prefs.listView && !prefs.compact && <ToolIllustration tool={tool} />}
              <ToolIcon slug={tool.slug} categoryId={tool.categoryId} className="size-6" />
              <h3>{tool.name}{recent && <small className="wb-seen">Recent</small>}</h3>
              <ArrowUpRight size={18} />
              <p>{tool.description}</p>
            </StudioLink>
            <button type="button" className="wb-pin" aria-label={`Pin ${tool.name}`} title={pinned ? "Unpin tool" : "Pin tool"} aria-pressed={pinned}
              onClick={() => toggleFavorite(tool.slug)}>
              <Star size={17} fill={pinned ? "currentColor" : "none"} />
            </button>
            <details>
              <summary>
                Quick info <ChevronDown size={15} />
                {tool.formatBadge && <span>{tool.formatBadge}</span>}
              </summary>
              <TryText slug={tool.slug} />
              <strong>{tool.engineTarget}</strong>
              <StudioLink className="wb-card-action" href={"/tools/" + tool.slug + "/"} target="_blank" rel="noopener noreferrer">
                Open in new tab <ArrowUpRight size={14}/>
              </StudioLink>
              <p>{tool.capabilities.join(" · ")}</p>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
