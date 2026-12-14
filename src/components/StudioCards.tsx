"use client";

import { ArrowRight, ArrowUpRight, Star } from "lucide-react";
import type { ReactNode } from "react";
import { ToolIcon } from "@/components/CategoryIcon";
import { StudioLink } from "@/components/StudioLink";
import { ToolPreviewArt } from "@/components/ToolPreviewArt";
import type { CategoryMeta, ToolEntry } from "@/data/catalog";

interface SectionHeaderProps {
  title: string;
  id?: string;
  rightSlot?: ReactNode;
}

export function SectionHeader({ title, id, rightSlot }: SectionHeaderProps) {
  return (
    <div className="flex items-center gap-4">
      <h2
        id={id}
        className="shrink-0 font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl"
      >
        {title}
      </h2>
      <div className="h-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}

interface ToolCardProps {
  tool: ToolEntry;
  category?: CategoryMeta;
  isFavorite: boolean;
  onToggleFavorite: (slug: string) => void;
}

export function FeaturedToolCard({
  tool,
  category,
  isFavorite,
  onToggleFavorite,
}: ToolCardProps) {
  const toneClass = `cat-tone-${tool.categoryId}`;

  return (
    <div
      className={`${toneClass} studio-card group flex flex-col justify-between rounded-2xl p-4 transition duration-150 hover:-translate-y-0.5 hover:border-[var(--border-strong)]`}
    >
      <div>
        {/* Micro header: category left + Featured right */}
        <div className="mb-3 flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
          <span>{category?.shortLabel ?? tool.categoryId}</span>
          <div className="flex items-center gap-2">
            <span>Featured</span>
            <button
              type="button"
              onClick={() => onToggleFavorite(tool.slug)}
              aria-label={isFavorite ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
              aria-pressed={isFavorite}
              className="flex size-5 items-center justify-center rounded text-[var(--text-muted)] transition hover:text-[var(--amber)]"
            >
              <Star
                className={`size-3.5 ${
                  isFavorite
                    ? "fill-[var(--amber)] text-[var(--amber)]"
                    : "opacity-55 group-hover:opacity-100"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Diagonal hatched illustration preview strip */}
        <StudioLink href={`/tools/${tool.slug}/`} className="block">
          <div className="studio-hatch flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <div className="studio-art-hover">
              <ToolPreviewArt slug={tool.slug} />
            </div>
          </div>
        </StudioLink>

        {/* Square pastel icon badge + bold title + summary */}
        <StudioLink href={`/tools/${tool.slug}/`} className="mt-3.5 block">
          <div className="flex items-center gap-2.5">
            <div
              className="flex size-8 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: "var(--cat-chip-bg)",
                color: "var(--cat-chip-fg)",
              }}
            >
              <ToolIcon
                slug={tool.slug}
                categoryId={tool.categoryId}
                className="size-4"
              />
            </div>
            <h3 className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)]">
              {tool.name}
            </h3>
          </div>
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {tool.description}
          </p>
        </StudioLink>
      </div>

      {/* Bottom-right Open action */}
      <div className="mt-3 flex justify-end">
        <StudioLink
          href={`/tools/${tool.slug}/`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] transition group-hover:text-[var(--accent)]"
        >
          <span>Open</span>
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </StudioLink>
      </div>
    </div>
  );
}

export function CompactToolCard({
  tool,
  isFavorite,
  onToggleFavorite,
}: ToolCardProps) {
  const toneClass = `cat-tone-${tool.categoryId}`;

  return (
    <div
      className={`${toneClass} studio-card group relative flex flex-col justify-between rounded-2xl p-4 transition duration-150 hover:-translate-y-0.5 hover:border-[var(--border-strong)]`}
    >
      {/* Top row: Pastel icon left + format badge / arrow + hover pin right */}
      <div className="flex items-start justify-between gap-2">
        <StudioLink
          href={`/tools/${tool.slug}/`}
          aria-label={`Open ${tool.name}`}
          className="flex size-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
          style={{
            backgroundColor: "var(--cat-chip-bg)",
            color: "var(--cat-chip-fg)",
          }}
        >
          <ToolIcon
            slug={tool.slug}
            categoryId={tool.categoryId}
            className="size-[18px]"
          />
        </StudioLink>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleFavorite(tool.slug)}
            aria-label={isFavorite ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
            aria-pressed={isFavorite}
            className={`flex size-6 items-center justify-center rounded-md transition ${
              isFavorite
                ? "opacity-100"
                : "opacity-40 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            }`}
          >
            <Star
              className={`size-3.5 ${
                isFavorite
                  ? "fill-[var(--amber)] text-[var(--amber)]"
                  : "text-[var(--text-muted)] hover:text-[var(--amber)]"
              }`}
            />
          </button>

          {tool.formatBadge ? (
            <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
              {tool.formatBadge}
            </span>
          ) : (
            <ArrowUpRight
              className="size-4 text-[var(--text-primary)]/80 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      {/* Title + concise description */}
      <StudioLink href={`/tools/${tool.slug}/`} className="mt-4 block flex-1">
        <h3 className="font-[family-name:var(--font-display)] text-[15px] font-bold leading-snug tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)]">
          {tool.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
          {tool.description}
        </p>
      </StudioLink>
    </div>
  );
}
