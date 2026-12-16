"use client";

import { ArrowUpRight, ChevronDown, Search, Star } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { ToolIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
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

export function ToolGrid({ tools }: { tools: ToolEntry[] }) {
  const { prefs, toggleFavorite } = useApp();

  return (
    <ul className="wb-tool-grid">
      {tools.map((tool) => {
        const pinned = prefs.favorites.includes(tool.slug);
        return (
          <li key={tool.slug}>
            <StudioLink href={`/tools/${tool.slug}/`} aria-label={`Open ${tool.name}`}>
              <ToolIcon slug={tool.slug} categoryId={tool.categoryId} className="size-6" />
              <h3>{tool.name}</h3>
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
              <strong>{tool.engineTarget}</strong>
              <p>{tool.capabilities.join(" · ")}</p>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
