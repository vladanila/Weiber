"use client";

import { type Family } from "@/lib/workflow";
import { ArrowRight, Sparkles } from "lucide-react";
import { readPrefs, writePrefs } from "@/lib/storage";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppContext";
import { FILE_WORKFLOWS, type WorkflowSource } from "@/data/workflows";
import { getToolBySlug } from "@/data/catalog";

interface ToolChainBarProps {
  file: File | (() => File) | null;
  currentSlug: WorkflowSource;
  label?: string;
  onPrepare?: () => void;
}

export function ToolChainBar({
  file,
  currentSlug,
  onPrepare,
  label = "Send output to",
}: ToolChainBarProps) {
  const router = useRouter();
  const { stageFileInput, prefs } = useApp();
  const preferred = prefs.preferredNext?.[currentSlug];

  if (!file) {
    return onPrepare ? (
      <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
        <button type="button" onClick={onPrepare}
          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-semibold text-[var(--accent)] disabled:opacity-50">
          Prepare for next tool
        </button>
        <span>Apply your changes without downloading a copy.</span>
      </div>
    ) : null;
  }

  const targets = FILE_WORKFLOWS[currentSlug]
    .filter((slug) => slug !== currentSlug)
    .map((slug) => getToolBySlug(slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
    .sort((a, b) => Number(b.slug === preferred) - Number(a.slug === preferred));

  if (targets.length === 0) return null;

  const handleChain = (targetSlug: string) => {
    const output = typeof file === "function" ? file() : file;
    stageFileInput(output, targetSlug);
    router.push(targetSlug === "workflows" ? "/workflows/" : `/tools/${targetSlug}/`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
        <Sparkles className="size-3.5 text-[var(--accent)]" />
        {label}:
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" className="wb-textlink" onClick={() => handleChain("workflows")}>
          Workflows <ArrowRight size={14} />
        </button>
        {targets.map((tool) => (
          <button
            key={tool.slug}
            type="button"
            onClick={() => handleChain(tool.slug)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {tool.slug === preferred && <span className="text-[var(--amber)]" aria-hidden="true">★</span>}
            <span>{tool.name}</span>
            <ArrowRight className="size-3" />
          </button>
        ))}
      </div>
      <label className="ml-auto flex min-w-0 items-center gap-2 text-[11px] text-[var(--text-secondary)]">
        Show first
        <select
          aria-label="Preferred next tool"
          className="max-w-36 truncate rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
          value={targets.some((item) => item.slug === preferred) ? preferred : ""}
          onChange={(e) => {
            const current = readPrefs();
            const preferredNext = { ...current.preferredNext };
            if (e.target.value) preferredNext[currentSlug] = e.target.value;
            else delete preferredNext[currentSlug];
            writePrefs({ ...current, preferredNext });
          }}
        >
          <option value="">Default order</option>
          {targets.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
        </select>
      </label>
    </div>
  );
}

export function DataHandoff({ data, kind }: { data: () => string; kind: Extract<Family, "json" | "csv"> }) {
  const { stageFileInput, stageTextInput } = useApp();
  const router = useRouter();
  const target = kind === "json" ? "json-formatter" : "csv-studio";
  return (
    <div className="wb-editor">
      <span className="text-sm font-semibold">Continue with {kind.toUpperCase()}</span>
      <div className="wb-edit-controls">
        <button type="button" onClick={() => {
          stageTextInput(data(), target, "data." + kind);
          router.push(`/tools/${target}/`);
        }}>{getToolBySlug(target)?.name} <ArrowRight /></button>
        <button type="button" onClick={() => {
          const file = new File([data()], "data." + kind, { type: kind === "json" ? "application/json" : "text/csv" });
          stageFileInput(file, "workflows");
          router.push("/workflows/");
        }}>Workflows <ArrowRight /></button>
      </div>
    </div>
  );
}
