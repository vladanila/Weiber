"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppContext";
import { getToolBySlug } from "@/data/catalog";

interface ToolChainBarProps {
  file: File | null;
  currentSlug: string;
  targetSlugs: string[];
  label?: string;
}

export function ToolChainBar({
  file,
  currentSlug,
  targetSlugs,
  label = "Send output to",
}: ToolChainBarProps) {
  const router = useRouter();
  const { stageFileInput, notify } = useApp();

  if (!file) return null;

  const targets = targetSlugs
    .filter((slug) => slug !== currentSlug)
    .map((slug) => getToolBySlug(slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  if (targets.length === 0) return null;

  const handleChain = (targetSlug: string, targetName: string) => {
    stageFileInput(file, targetSlug);
    notify(`Staged ${file.name} for ${targetName}`, "success");
    router.push(`/tools/${targetSlug}/`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
        <Sparkles className="size-3.5 text-[var(--accent)]" />
        {label}:
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        {targets.map((tool) => (
          <button
            key={tool.slug}
            type="button"
            onClick={() => handleChain(tool.slug, tool.name)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <span>{tool.name}</span>
            <ArrowRight className="size-3" />
          </button>
        ))}
      </div>
    </div>
  );
}
