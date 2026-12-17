import { ToolIcon } from "./CategoryIcon";
import { getToolBySlug, type ToolEntry } from "@/data/catalog";
import { ArrowRight, RotateCw } from "lucide-react";

interface ToolPreviewArtProps {
  slug: string;
}

export function ToolPreviewArt({ slug }: ToolPreviewArtProps) {
  switch (slug) {
    case "pdf-sign":
      return (
        <div className="flex h-16 w-36 flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 shadow-xs select-none">
          <svg viewBox="0 0 110 34" className="h-7 w-full" fill="none" aria-hidden="true">
            <path
              d="M6 25 C 14 8, 22 28, 34 16 C 42 7, 48 26, 60 15 C 70 6, 82 22, 102 12"
              stroke="var(--text-primary)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
          <div className="border-t border-[var(--border-subtle)] pt-1 font-[family-name:var(--font-mono)] text-[7.5px] font-bold tracking-wider text-[var(--text-muted)]">
            SIGN HERE ×
          </div>
        </div>
      );

    case "pdf-studio":
      return (
        <div className="flex items-center justify-center gap-2 select-none">
          <div className="flex items-center gap-1.5">
            <div className="flex h-14 w-10 items-start justify-start rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-xs">
              <span className="font-[family-name:var(--font-mono)] text-[9px] font-semibold text-[var(--text-muted)]">
                1
              </span>
            </div>
            <div className="flex h-11 w-13 items-start justify-end rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-xs">
              <span className="font-[family-name:var(--font-mono)] text-[9px] font-semibold text-[var(--text-primary)]">
                2
              </span>
            </div>
            <div className="flex h-14 w-10 items-start justify-start rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-xs">
              <span className="font-[family-name:var(--font-mono)] text-[9px] font-semibold text-[var(--text-muted)]">
                3
              </span>
            </div>
          </div>
          <RotateCw className="size-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
        </div>
      );

    case "pdf-compress":
      return (
        <div className="flex flex-col items-center justify-center gap-1 font-[family-name:var(--font-mono)] select-none">
          <span className="text-xs font-semibold text-[var(--text-primary)] line-through decoration-[1.5px]">
            12.4 MB
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">↓</span>
          <span className="rounded-md bg-[var(--cat-chip-bg)] px-2.5 py-1 text-xs font-bold text-[var(--cat-chip-fg)] shadow-xs">
            3.2 MB
          </span>
        </div>
      );

    case "contact-sheet":
      return (
        <div className="grid w-32 grid-cols-3 gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 shadow-xs select-none">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="space-y-0.5">
              <div className="h-4 w-full rounded-2xs bg-[var(--cat-chip-bg)]" />
              <div className="h-1 w-4/5 rounded bg-[var(--bg-muted)]" />
            </div>
          ))}
        </div>
      );

    case "batch-rename":
      return (
        <div className="flex flex-col gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[9.5px] shadow-xs select-none">
          <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
            <span className="line-through">IMG Final (1).png</span>
          </div>
          <div className="flex items-center gap-1 font-bold text-[var(--cat-chip-fg)]">
            <ArrowRight className="size-3 shrink-0" aria-hidden="true" />
            <span className="rounded-xs bg-[var(--cat-chip-bg)] px-1.5 py-0.5">
              01-hero-banner.png
            </span>
          </div>
        </div>
      );

    case "pdf-to-images":
      return (
        <div className="flex items-center justify-center gap-2.5 select-none">
          <div className="flex h-14 w-11 flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-xs">
            <span className="font-[family-name:var(--font-mono)] text-[8px] font-bold text-[var(--cat-chip-fg)]">
              PDF
            </span>
            <div className="space-y-1">
              <div className="h-1 w-full rounded bg-[var(--bg-muted)]" />
              <div className="h-1 w-4/5 rounded bg-[var(--bg-muted)]" />
            </div>
          </div>
          <ArrowRight className="size-3.5 text-[var(--text-muted)]" aria-hidden="true" />
          <div className="relative h-14 w-12">
            <div className="absolute right-0 top-1.5 h-11 w-10 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80" />
            <div className="relative flex h-12 w-10 flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-xs">
              <span className="font-[family-name:var(--font-mono)] text-[8px] font-bold text-[var(--text-primary)]">
                PNG
              </span>
              <div className="h-5 w-full rounded-xs bg-[var(--cat-chip-bg)]" />
            </div>
          </div>
        </div>
      );

    case "image-compress":
      return (
        <div className="flex flex-col items-center justify-center gap-1 font-[family-name:var(--font-mono)] select-none">
          <span className="text-xs font-semibold text-[var(--text-primary)] line-through decoration-[1.5px]">
            4.8 MB
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">↓</span>
          <span className="rounded-md bg-[var(--cat-chip-bg)] px-2.5 py-1 text-xs font-bold text-[var(--cat-chip-fg)] shadow-xs">
            620 KB
          </span>
        </div>
      );

    case "photo-editor":
      return (
        <div className="flex flex-col items-center justify-center gap-2 select-none">
          <div className="relative flex h-14 w-24 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 shadow-xs">
            <span className="absolute left-1.5 top-1.5 h-2.5 w-2.5 border-l-2 border-t-2 border-[var(--text-primary)]" />
            <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 border-r-2 border-t-2 border-[var(--text-primary)]" />
            <span className="absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b-2 border-l-2 border-[var(--text-primary)]" />
            <span className="absolute bottom-1.5 right-1.5 h-2.5 w-2.5 border-b-2 border-r-2 border-[var(--text-primary)]" />
            <div className="h-6 w-12 rounded-xs bg-[var(--cat-chip-bg)]" />
          </div>
          <div className="flex w-20 items-center gap-1">
            <div className="h-1 flex-1 rounded-full bg-[var(--border-strong)]" />
            <div className="size-2.5 rounded-full bg-[var(--text-primary)]" />
            <div className="h-1 w-6 rounded-full bg-[var(--border-subtle)]" />
          </div>
        </div>
      );

    case "zip-studio":
      return (
        <div className="flex items-center justify-center gap-2 select-none">
          <div className="flex flex-col gap-1 font-[family-name:var(--font-mono)] text-[9px] font-medium text-[var(--text-primary)]">
            <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 shadow-2xs">
              a.png
            </span>
            <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 shadow-2xs">
              b.pdf
            </span>
            <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 shadow-2xs">
              c.csv
            </span>
          </div>
          <ArrowRight className="size-3.5 text-[var(--text-muted)]" aria-hidden="true" />
          <div className="flex h-14 w-12 flex-col items-center justify-between rounded-md border border-[var(--cat-border)] bg-[var(--cat-chip-bg)] py-1.5 shadow-xs">
            <div className="flex flex-col gap-0.5">
              <span className="h-1 w-2 rounded-full bg-[var(--cat-chip-fg)]/45" />
              <span className="h-1 w-2 rounded-full bg-[var(--cat-chip-fg)]/45" />
              <span className="h-1 w-2 rounded-full bg-[var(--cat-chip-fg)]/45" />
            </div>
            <span className="rounded-xs bg-[var(--bg-surface)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[8px] font-bold text-[var(--text-primary)]">
              ZIP
            </span>
          </div>
        </div>
      );

    case "json-formatter":
      return (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[10px] leading-relaxed shadow-xs select-none">
          <div>
            <span className="text-[var(--text-muted)]">{"{"}</span>{" "}
            <span className="rounded-xs bg-[var(--cat-chip-bg)] px-1 font-semibold text-[var(--cat-chip-fg)]">
              &quot;local&quot;
            </span>
            <span className="text-[var(--text-muted)]">: true,</span>
          </div>
          <div>
            <span className="pl-2 text-[var(--text-secondary)]">&quot;uploads&quot;: 0</span>{" "}
            <span className="text-[var(--text-muted)]">{"}"}</span>
          </div>
        </div>
      );

    case "regex-tester":
      return (
        <div className="flex flex-col items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[10px] shadow-xs select-none">
          <span className="text-[var(--text-muted)]">/local-[a-z]+/g</span>
          <div className="text-[var(--text-secondary)]">
            run{" "}
            <span className="rounded-xs bg-[var(--cat-chip-bg)] px-1 font-bold text-[var(--cat-chip-fg)]">
              local-first
            </span>{" "}
            now
          </div>
        </div>
      );

    case "markdown-studio":
      return (
        <div className="grid w-44 grid-cols-2 gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 shadow-xs select-none">
          <div className="space-y-1 border-r border-[var(--border-subtle)] pr-1.5 font-[family-name:var(--font-mono)] text-[8px] text-[var(--text-muted)]">
            <div># Title</div>
            <div>- zero</div>
            <div>- local</div>
          </div>
          <div className="space-y-1 pl-0.5">
            <div className="text-[9px] font-bold text-[var(--text-primary)]">Title</div>
            <div className="h-1.5 w-10 rounded-full bg-[var(--cat-chip-bg)]" />
            <div className="h-1.5 w-8 rounded-full bg-[var(--bg-muted)]" />
          </div>
        </div>
      );

    case "gradient-lab":
      return (
        <div className="flex flex-col items-center gap-2 select-none">
          <div
            className="h-12 w-28 rounded-lg border border-[var(--border-subtle)] shadow-xs"
            style={{
              background: "linear-gradient(135deg, #2dd4bf 0%, #38bdf8 50%, #f59e0b 100%)",
            }}
          />
          <div className="flex items-center gap-3">
            <span className="size-2.5 rounded-full bg-[#2dd4bf] ring-2 ring-[var(--bg-surface)]" />
            <span className="size-2.5 rounded-full bg-[#38bdf8] ring-2 ring-[var(--bg-surface)]" />
            <span className="size-2.5 rounded-full bg-[#f59e0b] ring-2 ring-[var(--bg-surface)]" />
          </div>
        </div>
      );

    case "audio-inspector":
      return (
        <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 shadow-xs select-none">
          {[10, 22, 16, 30, 18, 26, 12, 24, 15, 20, 9].map((h, i) => (
            <span
              key={i}
              className="w-1 rounded-full bg-[var(--cat-chip-fg)]/75"
              style={{ height: `${h}px` }}
            />
          ))}
        </div>
      );

    case "gif-maker":
      return (
        <div className="flex items-center gap-1.5 select-none">
          {["01", "02", "03"].map((frame) => (
            <div
              key={frame}
              className="flex h-12 w-10 flex-col items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-xs"
            >
              <div className="h-6 w-full rounded-xs bg-[var(--cat-chip-bg)]" />
              <span className="font-[family-name:var(--font-mono)] text-[8px] font-semibold text-[var(--text-muted)]">
                {frame}
              </span>
            </div>
          ))}
        </div>
      );

    case "hash-generator":
      return (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[9.5px] leading-relaxed shadow-xs select-none">
          <div className="text-[var(--text-primary)]">
            <span className="rounded-xs bg-[var(--cat-chip-bg)] px-1 font-bold text-[var(--cat-chip-fg)]">
              89 50 4E 47
            </span>{" "}
            0D 0A 1A 0A
          </div>
          <div className="mt-0.5 text-[var(--text-secondary)]">→ SHA-256 verified</div>
        </div>
      );

    case "unit-converter":
      return (
        <div className="flex items-center gap-2 font-[family-name:var(--font-mono)] text-[10px] font-semibold select-none">
          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[var(--text-primary)] shadow-xs">
            1024 px
          </span>
          <span className="text-[var(--text-muted)]">⇄</span>
          <span className="rounded-md bg-[var(--cat-chip-bg)] px-2 py-1 text-[var(--cat-chip-fg)] shadow-xs">
            64 rem
          </span>
        </div>
      );

    case "word-counter":
      return (
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[10px] shadow-xs select-none">
          <span className="rounded-xs bg-[var(--cat-chip-bg)] px-1.5 py-0.5 font-bold text-[var(--cat-chip-fg)]">
            428 words
          </span>
          <span className="text-[var(--text-muted)]">~1.9m read</span>
        </div>
      );

    case "contrast-checker":
      return (
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[10px] shadow-xs select-none">
          <span className="font-bold text-[var(--text-primary)]">11.4:1</span>
          <span className="rounded-xs bg-[var(--cat-chip-bg)] px-1.5 py-0.5 font-bold text-[var(--cat-chip-fg)]">
            AAA PASS
          </span>
        </div>
      );

    case "password-generator":
      return (
        <div className="flex flex-col items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[10px] shadow-xs select-none">
          <span className="font-bold tracking-widest text-[var(--text-primary)]">
            k9#V!2pQ8@
          </span>
          <span className="rounded-xs bg-[var(--cat-chip-bg)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--cat-chip-fg)]">
            104 bits · Strong
          </span>
        </div>
      );

    case "percentage-calc":
      return (
        <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[10px] shadow-xs select-none">
          <span className="text-[var(--text-muted)]">15% × 240</span>
          <span className="text-[var(--text-muted)]">=</span>
          <span className="rounded-xs bg-[var(--cat-chip-bg)] px-1.5 py-0.5 font-bold text-[var(--cat-chip-fg)]">
            36
          </span>
        </div>
      );

    default: {
      const tool = getToolBySlug(slug);
      return tool && <div className="wb-mini-tool">
        <ToolIcon slug={slug} categoryId={tool.categoryId} className="size-7" />
        <span>{tool.formatBadge || tool.tagline}</span>
      </div>;
    }
  }
}

export function ToolIllustration({ tool }: { tool: ToolEntry }) {
  return <div aria-hidden="true" className="wb-mini" data-kind={tool.categoryId}>
    <ToolPreviewArt slug={tool.slug}/>
  </div>;
}
